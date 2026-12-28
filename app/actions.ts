"use server";

import {
  checkoutFormSchema,
  CheckoutFormValues,
} from "@/shared/constants/checkout-form-schema";
import { prisma } from "@/prisma/prisma-client";
import { OrderStatus } from "@prisma/client";
import { cookies } from "next/headers";
import { mailConfigured, sendEmail } from "@/shared/lib/send-email";
import {
  paymentMessage,
  verificationMessage,
} from "@/shared/components/shared/email-templates";
import { randomBytes } from "node:crypto";
import { calcCartItemTotalPrice } from "@/shared/lib/calc-cart-item-total-price";
import { formRegisterSchema } from "@/shared/components/shared/modals/auth-modal/forms/schema";
import { createPayment } from "@/shared/lib";
import { compare, hashSync } from "bcrypt";
import { getUserSession } from "@/shared/lib/get-user-session";

export async function createOrder(data: CheckoutFormValues) {
  try {
    data = checkoutFormSchema.parse(data);
    if (
      !process.env.YOOKASSA_STORE_ID ||
      !process.env.YOOKASSA_API_KEY ||
      !process.env.YOOKASSA_CALLBACK_URL
    )
      throw new Error("Payment unavailable");
    const cookieStore = cookies();
    const cartToken = (await cookieStore).get("cartToken")?.value;

    if (!cartToken) {
      throw new Error("Cart token not found");
    }

    const userCart = await prisma.cart.findFirst({
      include: {
        items: {
          include: {
            ingredients: true,
            productItem: {
              include: {
                product: true,
              },
            },
          },
        },
      },
      where: {
        token: cartToken,
      },
    });

    if (!userCart) {
      throw new Error("Cart not found");
    }

    const totalAmount = userCart.items.reduce(
      (sum, item) => sum + calcCartItemTotalPrice(item),
      0,
    );
    if (totalAmount <= 0 || totalAmount !== userCart.totalAmount) {
      throw new Error("Cart is empty");
    }

    const order = await prisma.order.create({
      data: {
        token: cartToken,
        fullName: data.firstName + " " + data.lastName,
        email: data.email,
        phone: data.phone,
        address: data.address,
        comment: data.comment || "",
        totalAmount,
        status: OrderStatus.PENDING,
        items: JSON.stringify(userCart.items),
      },
    });

    const paymentData = await createPayment({
      amount: order.totalAmount,
      orderId: order.id,
      description: "Оплата заказа #" + order.id,
    });

    if (!paymentData?.id || !paymentData.confirmation?.confirmation_url) {
      throw new Error("Payment data not found");
    }

    await prisma.order.update({
      where: {
        id: order.id,
      },
      data: {
        paymentId: paymentData.id,
      },
    });

    const paymentUrl = paymentData.confirmation.confirmation_url;

    await prisma.$transaction(async (tx) => {
      for (const item of userCart.items) {
        await tx.cartItem.deleteMany({
          where: {
            id: item.id,
            cartId: userCart.id,
            quantity: item.quantity,
            updatedAt: item.updatedAt,
          },
        });
      }
      const remaining = await tx.cartItem.findMany({
        where: { cartId: userCart.id },
        include: {
          ingredients: true,
          productItem: { include: { product: true } },
        },
      });
      await tx.cart.update({
        where: { id: userCart.id },
        data: {
          totalAmount: remaining.reduce(
            (sum, item) => sum + calcCartItemTotalPrice(item),
            0,
          ),
        },
      });
    });
    if (mailConfigured())
      await sendEmail(
        data.email,
        "Оплатите заказ №" + order.id,
        paymentMessage(order.id, totalAmount, paymentUrl),
      ).catch(() => console.error("Payment email failed"));
    return paymentUrl;
  } catch {
    throw new Error("Не удалось оформить заказ");
  }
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
