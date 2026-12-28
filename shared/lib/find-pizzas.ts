import { prisma } from "@/prisma/prisma-client";

export interface GetSearchParams {
  query?: string;
  sortBy?: string;
  sizes?: string;
  pizzaTypes?: string;
  ingredients?: string;
  priceFrom?: string;
  priceTo?: string;
}

const DEFAULT_MIN_PRICE = 0;
const DEFAULT_MAX_PRICE = 1000;

export const findPizzas = async (params: GetSearchParams) => {
  const ids = (value?: string) => {
    if (typeof value !== "string") return undefined;
    const valid = value
      .split(",")
      .slice(0, 100)
      .map(Number)
      .filter((n) => Number.isSafeInteger(n) && n > 0 && n <= 2147483647);
    return valid.length ? valid : undefined;
  };
  const price = (value: string | undefined, fallback: number) => {
    const n = Number(value);
    return Number.isInteger(n) && n >= 0 && n <= 2147483647 ? n : fallback;
  };
  const sizes = ids(params.sizes);
  const pizzaTypes = ids(params.pizzaTypes);
  const ingredientsIdArr = ids(params.ingredients);
  const minPrice = price(params.priceFrom, DEFAULT_MIN_PRICE);
  const maxPrice = price(params.priceTo, DEFAULT_MAX_PRICE);

  const variant = {
    size: { in: sizes },
    pizzaType: { in: pizzaTypes },
    price: { gte: minPrice, lte: maxPrice },
  };
  const categories = await prisma.category.findMany({
    orderBy: { id: "asc" },
    include: {
      products: {
        orderBy: { id: "desc" },
        where: {
          ingredient: ingredientsIdArr
            ? { some: { id: { in: ingredientsIdArr } } }
            : undefined,
          items: { some: variant },
        },
        include: {
          ingredient: true,
          items: { where: variant, orderBy: { price: "asc" } },
        },
      },
    },
  });
  const direction =
    params.sortBy === "asc" ? 1 : params.sortBy === "desc" ? -1 : 0;
  if (direction)
    for (const category of categories) {
      category.products.sort(
        (a, b) => direction * (a.items[0].price - b.items[0].price),
      );
    }
  const order = [
    "Пиццы",
    "Бургеры",
    "Комбо",
    "Закуски",
    "Завтрак",
    "Коктейли",
    "Напитки",
    "Десерты",
    "Соусы",
  ];
  const rank = (name: string) =>
    order.includes(name) ? order.indexOf(name) : order.length;
  return categories.sort((a, b) => rank(a.name) - rank(b.name));
};
