"use server";

import {
  checkoutFormSchema,
  CheckoutFormValues,
} from "@/shared/constants/checkout-form-schema";
import { prisma } from "@/prisma/prisma-client";
import { z } from "zod";
import { reserveOrder, finalizeOrder } from "@/shared/lib/checkout-cart";
import { deliverOrderMail, paymentLink } from "@/shared/lib/order-events";
import { orderServices } from "@/shared/lib/order-services";
import { cookies } from "next/headers";
import { mailConfigured, sendEmail } from "@/shared/lib/send-email";
import { verificationMessage } from "@/shared/components/shared/email-templates";
import { randomBytes } from "node:crypto";
import { formRegisterSchema } from "@/shared/components/shared/modals/auth-modal/forms/schema";
import { createPayment } from "@/shared/lib";
import { compare, hashSync } from "bcrypt";
import { getUserSession } from "@/shared/lib/get-user-session";

export async function createOrder(data: CheckoutFormValues, expected: number) {
  const customer = checkoutFormSchema.parse(data);
  const token = z.uuid().parse((await cookies()).get("cartToken")?.value);
  if (
    !process.env.YOOKASSA_STORE_ID ||
    !process.env.YOOKASSA_API_KEY ||
    !process.env.YOOKASSA_CALLBACK_URL
  )
    throw Error("Payment unavailable");
  const snapshot = await reserveOrder(
    token,
    customer,
    z.number().positive().int().parse(expected),
  );
  const { order, checkoutKey } = snapshot;
  const payment = await createPayment({
    amount: order.totalAmount,
    orderId: order.id,
    description: "BRASA · Заказ №" + order.id,
    checkoutKey,
  });
  const id = z.string().min(1).parse(payment?.id);
  const url = paymentLink(payment?.confirmation?.confirmation_url);
  await finalizeOrder(snapshot, id, url);
  await deliverOrderMail(orderServices, order.id, "payment");
  return url;
}

type AccountInput = { email: string; fullName: string; password: string };
function validateAccount(input: AccountInput) {
  const { email, fullName, password } = formRegisterSchema.parse({
    ...input,
    confirmPassword: input.password,
  });
  if (Buffer.byteLength(password) > 72)
    throw new Error("Слишком длинный пароль");
  return { email, fullName, password: hashSync(password, 10) };
}

export async function updateUserInfo(body: AccountInput) {
  const user = await getUserSession();
  if (!user?.id) throw new Error("Требуется вход");
  const { email, fullName, password } = validateAccount(body);
  await prisma.user.update({
    where: { id: Number(user.id), email },
    data: { fullName, password },
  });
}

export async function registerUser(body: AccountInput) {
  if (!mailConfigured()) return "unavailable";
  const data = validateAccount(body);
  const existing = await prisma.user.findUnique({
    where: { email: data.email },
    include: { verificationCode: true },
  });
  const code = randomBytes(32).toString("hex");
  const previous = existing?.verificationCode;
  if (existing) {
    if (
      existing.verified ||
      !previous ||
      !(await compare(body.password, existing.password))
    )
      return "exists";
    if (Date.now() - previous.createdAt.getTime() < 60000) return "wait";
    const changed = await prisma.verificationCode.updateMany({
      where: { id: previous.id, code: previous.code },
      data: { code, createdAt: new Date() },
    });
    if (!changed.count) return "wait";
  } else {
    await prisma.user.create({
      data: { ...data, verificationCode: { create: { code } } },
    });
  }
  try {
    await sendEmail(data.email, "Подтвердите почту", verificationMessage(code));
    return "sent";
  } catch {
    // Keep the previous link usable if the provider rejected the replacement.
    if (previous)
      await prisma.verificationCode.updateMany({
        where: { id: previous.id, code },
        data: { code: previous.code, createdAt: previous.createdAt },
      });
    else
      await prisma.$transaction(async (tx) => {
        const pending = await tx.verificationCode.findFirst({
          where: { code },
        });
        if (!pending) return;
        await tx.verificationCode.delete({ where: { id: pending.id, code } });
        await tx.user.deleteMany({
          where: { id: pending.userId, verified: null },
        });
      });
    return "unavailable";
  }
}
