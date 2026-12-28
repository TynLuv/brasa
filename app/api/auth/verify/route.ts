import { prisma } from "@/prisma/prisma-client";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const code = req.nextUrl.searchParams.get("code");

    if (!code || !/^[a-f0-9]{64}$/.test(code)) {
      return NextResponse.json({ error: "Неверный код" }, { status: 400 });
    }

    const verificationCode = await prisma.verificationCode.findFirst({
      where: {
        code,
        createdAt: { gte: new Date(Date.now() - 86400000) },
      },
    });

    if (!verificationCode) {
      return NextResponse.json({ error: "Неверный код" }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.user.update({
        where: {
          id: verificationCode.userId,
        },
        data: {
          verified: new Date(),
        },
      }),
      prisma.verificationCode.delete({
        where: {
          id: verificationCode.id,code,
        },
      }),
    ]);

    return NextResponse.redirect(new URL("/?verified", req.url));
  } catch {
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
