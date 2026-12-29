import { prisma } from "@/prisma/prisma-client";
import { createHash } from "node:crypto";
import { type CheckoutFormValues } from "@/shared/constants/checkout-form-schema";
import {
  itemsInclude,
  lockCart,
  updateCartTotalAmount,
} from "./update-cart-total-amount";
import { calcCartItemTotalPrice } from "./calc-cart-item-total-price";

export async function reserveOrder(
  token: string,
  customer: CheckoutFormValues,
  expected: number,
) {
  return prisma.$transaction(
    async (tx) => {
      const cartId = await lockCart(tx, token);
      if (!cartId) throw Error("Missing cart");
      const items = await tx.cartItem.findMany({
        where: { cartId },
        include: itemsInclude,
        orderBy: { id: "asc" },
      });
      const totalAmount = items.reduce(
        (s, i) => s + calcCartItemTotalPrice(i),
        0,
      );
      if (!items.length || totalAmount <= 0 || totalAmount !== expected)
        throw Error("Cart changed");
      // Параллельные отправки одного снимка используют один заказ и один платёж.
      const checkoutKey = createHash("sha256")
        .update(
          JSON.stringify([
            token,
            totalAmount,
            items.map((i) => [i.id, i.quantity, i.updatedAt]),
          ]),
        )
        .digest("hex");
      const order = await tx.order.upsert({
        where: { checkoutKey },
        update: {},
        create: {
          token,
          checkoutKey,
          totalAmount,
          items: JSON.parse(JSON.stringify(items)),
          status: "PENDING",
          fullName: customer.firstName + " " + customer.lastName,
          email: customer.email,
          phone: customer.phone,
          address: customer.address,
          comment: customer.comment || "",
        },
      });
      if (
        order.email !== customer.email ||
        order.address !== customer.address ||
        order.phone !== customer.phone ||
        order.fullName !== customer.firstName + " " + customer.lastName ||
        order.comment !== (customer.comment || "")
      )
        throw Error("Checkout already in progress");
      return { order, checkoutKey, items, cartId };
    },
    { timeout: 20000 },
  );
}

export async function finalizeOrder(
  snapshot: Awaited<ReturnType<typeof reserveOrder>>,
  paymentId: string,
  paymentUrl: string,
) {
  const { order, items, cartId } = snapshot;
  return prisma.$transaction(
    async (tx) => {
      if ((await lockCart(tx, order.token)) !== cartId)
        throw Error("Missing cart");
      const saved = await tx.order.updateMany({
        where: { id: order.id, paymentId: null, status: "PENDING" },
        data: { paymentId, paymentUrl },
      });
      if (saved.count) {
        // Вычитаем только заказанное количество. Новые строки не затрагиваем.
        const current = await tx.cartItem.findMany({ where: { cartId } });
        const quantities = new Map(items.map((i) => [i.id, i.quantity]));
        const remove: number[] = [];
        for (const item of current) {
          const qty = quantities.get(item.id);
          if (!qty) continue;
          if (item.quantity <= qty) remove.push(item.id);
          else
            await tx.cartItem.update({
              where: { id: item.id },
              data: { quantity: { decrement: qty } },
            });
        }
        await tx.cartItem.deleteMany({ where: { cartId, id: { in: remove } } });
      } else if (
        !(await tx.order.findFirst({ where: { id: order.id, paymentId } }))
      )
        throw Error("Payment conflict");
      return updateCartTotalAmount(tx, cartId);
    },
    { timeout: 20000 },
  );
}
