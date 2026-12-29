import { prisma } from "@/prisma/prisma-client";
import {
  lockCart,
  updateCartTotalAmount,
} from "@/shared/lib/update-cart-total-amount";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

type Context = { params: Promise<{ id: string }> };
async function modify(req: NextRequest, { params }: Context) {
  const token = z.uuid().safeParse(req.cookies.get("cartToken")?.value);
  if (!token.success)
    return NextResponse.json({ error: "Missing cart" }, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647)
    return NextResponse.json({ error: "Invalid item" }, { status: 400 });
  const body =
    req.method === "PATCH"
      ? z
          .object({ quantity: z.number().int().min(1).max(99) })
          .safeParse(await req.json().catch(() => null))
      : null;
  if (body && !body.success)
    return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });
  const cart = await prisma.$transaction(
    async (tx) => {
      const cartId = await lockCart(tx, token.data);
      if (!cartId) return null;
      const where = { id, cartId };
      const result = body
        ? await tx.cartItem.updateMany({ where, data: body.data })
        : await tx.cartItem.deleteMany({ where });
      return result.count ? updateCartTotalAmount(tx, cartId) : null;
    },
    { timeout: 20000 },
  );
  return cart
    ? NextResponse.json(cart)
    : NextResponse.json({ error: "Item not found" }, { status: 404 });
}
export { modify as PATCH, modify as DELETE };
