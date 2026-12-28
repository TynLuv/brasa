import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/prisma/prisma-client";
import { randomUUID } from "node:crypto";
import { compare, hashSync } from "bcrypt";
import { UserRole } from "@prisma/client";
import { NextAuthOptions } from "next-auth";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    GitHubProvider({
      clientId: process.env.GITHUB_ID || "",
      clientSecret: process.env.GITHUB_SECRET || "",
      profile(profile) {
        return {
          id: String(profile.id),
          name: profile.name || profile.login,
          email: profile.email,
          image: profile.avatar_url,
          role: "USER" as UserRole,
        };
      },
    }),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "E-Mail", type: "text", placeholder: "user@test.ru" },
        password: { label: "Пароль", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials) return null;
        const values = {
          email: credentials.email,
        };

        const findUser = await prisma.user.findFirst({
          where: values,
        });

        if (!findUser || findUser.provider) return null;
        // Never allow legacy tutorial logins on a production installation.
        if (
          process.env.NODE_ENV === "production" &&
          ["admin@test.ru", "user@test.ru"].includes(findUser.email)
        )
          return null;

        const isPasswordValid = await compare(
          credentials.password,
          findUser.password,
        );

        if (!isPasswordValid) return null;

        if (!findUser.verified) return null;

        return {
          id: String(findUser.id),
          email: findUser.email,
          name: findUser.fullName,
          role: findUser.role,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      try {
        if (account?.provider === "credentials") {
          return true;
        }

        if (!user.email || !account?.providerAccountId) return false;
        const existing = await prisma.user.findUnique({
          where: { email: user.email },
        });
        if (existing)
          return (
            existing.provider === account.provider &&
            existing.providerId === account.providerAccountId
          );
        if (
          await prisma.user.findFirst({
            where: {
              provider: account.provider,
              providerId: account.providerAccountId,
            },
          })
        )
          return false;
        await prisma.user.create({
          data: {
            email: user.email,
            fullName: user.name || "User #" + user.id,
            password: hashSync(randomUUID(), 10),
            verified: new Date(),
            provider: account?.provider,
            providerId: account?.providerAccountId,
          },
        });

        return true;
      } catch {
        console.error("OAuth sign-in failed");
        return false;
      }
    },
    async jwt({ token, user }) {
      if (!user || !token.email) {
        return token;
      }
      const findUser = await prisma.user.findFirst({
        where: {
          email: token.email!,
        },
      });

      if (findUser) {
        token.id = String(findUser.id);
        token.email = findUser.email;
        token.fullName = findUser.fullName;
        token.role = findUser.role;
      }

      return token;
    },
    session({ session, token }) {
      if (session?.user) {
        session.user.id = token.id;
        session.user.role = token.role;
      }

      return session;
    },
  },
};
