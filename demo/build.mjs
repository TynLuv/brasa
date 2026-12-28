import fs from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { createRequire } from "node:module";
const load = createRequire(import.meta.url);
const { findPizzas } = load("../shared/lib/find-pizzas.ts");
const { getComboPrices } = load("../shared/lib/combo-prices.ts");
const { getCampaigns } = load("../shared/lib/campaigns.ts");
const { menuDish } = load("../shared/lib/menu.ts");
const { prisma } = load("../prisma/prisma-client.tsx");
const out = "out/brasa";
await fs.mkdir(out, { recursive: true });
const [groups, prices, reels] = await Promise.all([
  findPizzas({}),
  getComboPrices(),
  getCampaigns(),
]).finally(() => prisma.$disconnect());
// Only the public menu is included in the static build.
const menu = groups.map(({ id, name, products }) => ({
  id,
  name,
  products: products.map((p) => ({
    id: p.id,
    name: p.name,
    imageUrl: menuDish(p).imageUrl,
    items: p.items.map(({ id, size, pizzaType, price }) => ({
      id,
      size,
      pizzaType,
      price,
    })),
    ingredient: p.ingredient.map(({ id, name, price }) => ({
      id,
      name,
      price,
    })),
  })),
}));
if (
  !menu.length ||
  !menu.every((g) =>
    g.products.every((p) => /^\/menu\/[\w-]+\.webp$/.test(p.imageUrl)),
  )
)
  throw Error("Missing local photo");
await fs.writeFile(
  out + "/catalog.json",
  JSON.stringify({ menu, prices, reels }),
);
for (const folder of ["menu", "brasa"])
  await fs.mkdir(out + "/" + folder, { recursive: true });
const assets = new Set(menu.flatMap((g) => g.products.map((p) => p.imageUrl)));
for (const file of [
  "ember.svg",
  "logo.svg",
  "fire.webp",
  "pair.webp",
  "fire.mp4",
  "pair.mp4",
  "shake.mp4",
])
  assets.add("/brasa/" + file);
for (const file of assets) await fs.copyFile("public" + file, out + file);
const result = await build({
  entryPoints: ["demo/main.jsx"],
  bundle: true,
  minify: true,
  write: false,
  jsx: "automatic",
  platform: "browser",
  define: { "process.env.NODE_ENV": '"production"' },
  alias: {
    "next/navigation": "./demo/navigation.jsx",
    "next/link": "./demo/navigation.jsx",
    "next/image": "./demo/image.jsx",
    "@/shared/services/api-client": "./demo/catalog.js",
  },
});
const css = await postcss([tailwind({ optimize: true })]).process(
  await fs.readFile("app/globals.css", "utf8"),
  { from: path.resolve("app/globals.css") },
);
const relative = (s) =>
  s
    .replaceAll('"/brasa/', '"./brasa/')
    .replaceAll('"/menu/', '"./menu/')
    .replaceAll("url(/", "url(./");
await fs.writeFile(out + "/menu.js", relative(result.outputFiles[0].text));
await fs.writeFile(
  out + "/menu.css",
  relative(css.css) + "\n" + (await fs.readFile("demo/basket.css", "utf8")),
);
await fs.copyFile("demo/index.html", out + "/index.html");
await fs.writeFile(out + "/.nojekyll", "");
console.log("Public menu", menu.flatMap((g) => g.products).length, "products");
