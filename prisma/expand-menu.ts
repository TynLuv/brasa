import { PrismaClient } from "@prisma/client";
import { specials } from "../shared/constants/specials";
const db = new PrismaClient();
async function main() {
  await db.$transaction(
    async (tx) => {
      const extras = await tx.ingredient.findMany({ select: { id: true } });
      const categories = await tx.category.findMany({
        include: { products: { select: { name: true } } },
      });
      const existing = new Map(categories.map((c) => [c.name, c]));
      for (const dish of specials) {
        const { name, category, key, price } = dish;
        let group = existing.get(category);
        if (!group) {
          group = await tx.category.upsert({
            where: { name: category },
            create: { name: category },
            update: {},
            include: { products: { select: { name: true } } },
          });
          existing.set(category, group);
        }
        const categoryId = group.id;
        if (group.products.some((p) => p.name === name)) continue;
        const pizza = category === "Пиццы";
        const variants = pizza
          ? [20, 30, 40].flatMap((size, i) =>
              (size === 20 ? [1] : [1, 2]).map((pizzaType) => ({
                size,
                pizzaType,
                price: price + 100 * i,
              })),
            )
          : [{ price }];
        await tx.product.create({
          data: {
            name,
            categoryId,
            imageUrl: "/menu/" + key + ".webp",
            items: { create: variants },
            ingredient: pizza ? { connect: extras } : undefined,
          },
        });
      }
    },
    { timeout: 120000 },
  );
  console.log(
    await db.category.findMany({
      select: { name: true, _count: { select: { products: true } } },
    }),
  );
}
main()
  .catch((e) => {
    console.error(e.code, e.message?.slice(-140));
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
