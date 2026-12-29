import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { lockCart } from "./update-cart-total-amount";
export async function findOrCreateCart(
  tx: Prisma.TransactionClient,
  token?: string,
) {
  const id = token ? await lockCart(tx, token) : undefined;
  if (id && token) return { id, token };
  return tx.cart.create({ data: { token: randomUUID() } });
}
