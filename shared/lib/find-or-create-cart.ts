import { randomUUID } from "node:crypto";
import { prisma } from "@/prisma/prisma-client";

export const findOrCreateCart = async (token: string) => {
  let userCart = await prisma.cart.findFirst({
    where: {
      token,
    },
  });

  if (!userCart) {
    token = randomUUID();
    userCart = await prisma.cart.create({
      data: {
        token,
      },
    });
  }

  return userCart;
};
