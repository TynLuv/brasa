import type { Prisma } from "@prisma/client";
import { calcCartItemTotalPrice } from "./calc-cart-item-total-price";
export const itemsInclude = {
  productItem: { include: { product: true } },
  ingredients: true,
} as const;

export async function lockCart(tx: Prisma.TransactionClient, token: string) {
  const [row] = await tx.$queryRaw<
    { id: number }[]
  >`SELECT id FROM "Cart" WHERE token=${token} FOR UPDATE`;
  return row?.id;
}

export async function updateCartTotalAmount(
  tx: Prisma.TransactionClient,
  cartId: number,
) {
  const items = await tx.cartItem.findMany({
    where: { cartId },
    include: itemsInclude,
    orderBy: { createdAt: "desc" },
  });
  const totalAmount = items.reduce(
    (sum, item) => sum + calcCartItemTotalPrice(item),
    0,
  );
  await tx.cart.update({ where: { id: cartId }, data: { totalAmount } });
  return { items, totalAmount };
}
