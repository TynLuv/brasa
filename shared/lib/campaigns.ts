import { prisma } from "@/prisma/prisma-client";

const campaigns = [
  {
    key: "pair",
    name: "Два чизбургера Brasa",
    tag: "Акция",
    title: "Бургеры на двоих",
    caption: "Два чизбургера Brasa по специальной цене за набор.",
  },
  {
    key: "fire",
    name: "Маргарита",
    tag: "Из печи",
    title: "Огонь и базилик",
    caption: "Маргарита с моцареллой, томатами и свежим базиликом.",
  },
  {
    key: "milk",
    name: "Молочный коктейль с печеньем",
    tag: "На десерт",
    title: "Печенье в шейке",
    caption: "Молочный шейк с хрустящей шоколадной крошкой.",
  },
];

// Предложения доступны и при активных фильтрах каталога.
export async function getCampaigns() {
  const products = await prisma.product.findMany({
    where: {
      name: { in: [...campaigns.map((c) => c.name), "Чизбургер Forno"] },
    },
    select: {
      id: true,
      name: true,
      items: {
        select: { price: true, id: true },
        orderBy: { price: "asc" },
        take: 1,
      },
    },
  });
  const single = products.find((p) => p.name === "Чизбургер Forno")?.items[0]
    ?.price;
  return campaigns.flatMap((c) => {
    const product = products.find((p) => p.name === c.name);
    const item = product?.items[0];
    if (!product || !item) return [];
    const saving = c.key === "pair" && single ? single * 2 - item.price : 0;
    return [
      {
        ...c,
        price: item.price,
        href: "/product/" + product.id + "?variant=" + item.id,
        caption:
          saving > 0
            ? "Два чизбургера в одном наборе. На " +
              saving +
              " ₽ дешевле, чем по отдельности."
            : c.caption,
      },
    ];
  });
}
export type Campaign = Awaited<ReturnType<typeof getCampaigns>>[number];
