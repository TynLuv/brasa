import { prisma } from "@/prisma/prisma-client";
import { updateCartTotalAmount } from "@/shared/lib/update-cart-total-amount";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

type Context = { params: Promise<{ id: string }> };

async function modify(req: NextRequest, { params }: Context) {
  const token = req.cookies.get("cartToken")?.value;
  if (!token)
    return NextResponse.json({ error: "Missing cart" }, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1)
    return NextResponse.json({ error: "Invalid item" }, { status: 400 });
  const where = { id, cart: { token } };
  let result;
  if (req.method === "DELETE") {
    result = await prisma.cartItem.deleteMany({ where });
  } else {
    const body = z
      .object({ quantity: z.number().int().min(1).max(99) })
      .safeParse(await req.json().catch(() => null));
    if (!body.success)
      return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });
    result = await prisma.cartItem.updateMany({ where, data: body.data });
  }
  if (!result.count)
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  return NextResponse.json(await updateCartTotalAmount(token));
}
export { modify as PATCH, modify as DELETE };
