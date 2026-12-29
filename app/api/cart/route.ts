import { prisma } from "@/prisma/prisma-client";
import { NextRequest, NextResponse } from "next/server";
import { findOrCreateCart } from "@/shared/lib/find-or-create-cart";
import { z } from "zod";
import { updateCartTotalAmount } from "@/shared/lib/update-cart-total-amount";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("cartToken")?.value;

    if (!z.uuid().safeParse(token).success || !token) {
      return NextResponse.json({ totalAmount: 0, items: [] });
    }

    const userCart = await prisma.cart.findUnique({
      where: { token },
      include: {
        items: {
          orderBy: {
            createdAt: "desc",
          },
          include: {
            productItem: {
              include: {
                product: true,
              },
            },
            ingredients: true,
          },
        },
      },
    });

    return NextResponse.json(
      userCart
        ? { items: userCart.items, totalAmount: userCart.totalAmount }
        : { items: [], totalAmount: 0 },
    );
  } catch (error) {
    console.log("[CART_GET Server error", error);
    return NextResponse.json(
      { message: "Не удалось получить корзину" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const parsed = z
      .object({
        productItemId: z.number().int().positive().max(2147483647),
        ingredients: z
          .array(z.number().int().positive().max(2147483647))
          .max(50)
          .optional(),
      })
      .safeParse(await req.json().catch(() => null));
    if (!parsed.success)
      return NextResponse.json({ error: "Invalid item" }, { status: 400 });
    const data = parsed.data;
    const variant = await prisma.productItem.findUnique({
      where: { id: data.productItemId },
      select: { product: { select: { ingredient: { select: { id: true } } } } },
    });
    if (
      !variant ||
      data.ingredients?.some(
        (id) => !variant.product.ingredient.some((i) => i.id === id),
      )
    )
      return NextResponse.json({ error: "Invalid item" }, { status: 400 });
    const result = await prisma.$transaction(
      async (tx) => {
        const userCart = await findOrCreateCart(
          tx,
          z.uuid().safeParse(req.cookies.get("cartToken")?.value).data,
        );
        const token = userCart.token;

        // Одна строка корзины соответствует точному набору добавок.
        const extras = [...new Set(data.ingredients ?? [])];
        const findCartItem = await tx.cartItem.findFirst({
          where: {
            cartId: userCart.id,
            productItemId: data.productItemId,
            ingredients: { every: { id: { in: extras } } },
            AND: extras.map((id) => ({ ingredients: { some: { id } } })),
          },
        });

        if (findCartItem) {
          if (findCartItem.quantity >= 99) return null;
          await tx.cartItem.update({
            where: {
              id: findCartItem.id,
            },
            data: {
              quantity: { increment: 1 },
            },
          });
        } else {
          await tx.cartItem.create({
            data: {
              cartId: userCart.id,
              productItemId: data.productItemId,
              quantity: 1,
              ingredients: { connect: extras.map((id) => ({ id })) },
            },
          });
        }

        return { cart: await updateCartTotalAmount(tx, userCart.id), token };
      },
      { timeout: 20000 },
    );
    if (!result)
      return NextResponse.json({ error: "Quantity limit" }, { status: 400 });
    const { cart: updatedUserCart, token } = result;

    const resp = NextResponse.json(updatedUserCart);
    resp.cookies.set("cartToken", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: req.nextUrl.protocol === "https:",
    });
    return resp;
  } catch (error) {
    console.log("[CART_POST Server error", error);
    return NextResponse.json(
      { message: "Не удалось создать корзину" },
      { status: 500 },
    );
  }
}
