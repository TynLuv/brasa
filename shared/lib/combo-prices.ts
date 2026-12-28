import { prisma } from "@/prisma/prisma-client";
import { menuDish } from "./menu";

// Стоимость тех же позиций по отдельности, без учёта фильтров посетителя.
const contents: Record<string, string[]> = {
  chickenbox: ["bites", "fries", "cheddar"],
  pizzadrink: ["pepperoni", "berry"],
  twopizzas: ["pepperoni", "ham"],
  coffeebox: ["brownie", "caramel"],
  pair: ["classic", "classic"],
  solo: ["classic", "fries", "cola"],
};
export async function getComboPrices() {
  const rows = await prisma.productItem.findMany({
    where: { OR: [{ size: null }, { size: 20, pizzaType: 1 }] },
    select: {
      price: true,
      product: { select: { name: true, imageUrl: true } },
    },
  });
  const prices = new Map(
    rows.map((row) => [menuDish(row.product).key, row.price]),
  );
  const totals: Record<string, number> = {};
  for (const [combo, keys] of Object.entries(contents)) {
    if (keys.every((key) => prices.has(key)))
      totals[combo] = keys.reduce(
        (sum, key) => sum + (prices.get(key) ?? 0),
        0,
      );
  }
  return totals;
}
