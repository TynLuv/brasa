import { menuDish } from "@/shared/lib/menu";
export const catalog = {};
export const products = () => catalog.menu.flatMap((g) => g.products);
export const Api = {
  products: {
    search: async (q) =>
      products()
        .filter((p) =>
          menuDish(p).name.toLowerCase().includes(q.trim().toLowerCase()),
        )
        .slice(0, 5),
  },
  ingredients: {
    getAll: async () =>
      Array.from(
        new Map(
          products().flatMap((p) => p.ingredient.map((i) => [i.id, i])),
        ).values(),
      ),
  },
};
export function filtered(params) {
  const ids = (k) => params.get(k)?.split(",").map(Number);
  const sizes = ids("sizes"),
    types = ids("pizzaTypes"),
    extras = ids("ingredients");
  const direction = { asc: 1, desc: -1 }[params.get("sortBy")] || 0;
  return catalog.menu
    .map((g) => ({
      ...g,
      products: g.products
        .filter(
          (p) => !extras || p.ingredient.some((i) => extras.includes(i.id)),
        )
        .map((p) => ({
          ...p,
          items: p.items.filter(
            (v) =>
              (!sizes || sizes.includes(v.size)) &&
              (!types || types.includes(v.pizzaType)) &&
              v.price >= Number(params.get("priceFrom") || 0) &&
              v.price <= Number(params.get("priceTo") || 1000),
          ),
        }))
        .filter((p) => p.items.length)
        .sort((a, b) => direction * (a.items[0].price - b.items[0].price)),
    }))
    .filter((g) => g.products.length);
}
