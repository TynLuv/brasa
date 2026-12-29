import { menuDish } from "@/shared/lib/menu";
import { z } from "zod";

export function verificationMessage(code: string) {
  const link = new URL(
    "/api/auth/verify",
    process.env.NEXTAUTH_URL || "http://localhost:3000",
  );
  link.searchParams.set("code", code);
  return "Подтвердите регистрацию в BRASA в течение суток.\n" + link.href;
}
export function paymentMessage(id: number, total: number, url: string) {
  return (
    "Заказ №" + id + " на сумму " + total + " ₽. Ссылка для оплаты\n" + url
  );
}
const snapshot = z
  .array(
    z.object({
      quantity: z.number().int().positive(),
      ingredients: z.array(z.object({ name: z.string(), price: z.number() })),
      productItem: z.object({
        price: z.number(),
        size: z.number().nullish(),
        pizzaType: z.number().nullish(),
        product: z.object({
          name: z.string(),
          imageUrl: z.string().default(""),
        }),
      }),
    }),
  )
  .min(1);

export function orderItems(value: unknown) {
  // Старые заказы содержат JSON внутри строки.
  for (let i = 0; i < 2 && typeof value === "string"; i++)
    value = JSON.parse(value);
  return snapshot.parse(value);
}
export function receiptMessage(id: number, value: unknown, total?: number) {
  const lines = orderItems(value).map(
    ({ quantity, productItem: p, ingredients }) => {
      const price =
        quantity * (p.price + ingredients.reduce((s, i) => s + i.price, 0));
      const details = [
        p.size && p.size + " см",
        p.pizzaType &&
          (p.pizzaType === 1 ? "традиционное тесто" : "тонкое тесто"),
        ...ingredients.map((i) => i.name),
      ].filter(Boolean);
      return (
        [menuDish(p.product).name, ...details].join(", ") +
        " × " +
        quantity +
        " — " +
        price +
        " ₽"
      );
    },
  );
  return [
    "Спасибо за заказ №" + id + "! Оплата получена.",
    ...lines,
    total !== undefined ? "Итого " + total + " ₽" : "",
  ].join("\n");
}
