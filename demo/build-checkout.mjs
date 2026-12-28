import fs from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
const bundle = async (entry, format) =>
  (
    await build({
      entryPoints: [entry],
      bundle: true,
      minify: true,
      write: false,
      jsx: "automatic",
      platform: "browser",
      format,
      define: { "process.env.NODE_ENV": '"production"' },
      alias: {
        "next/link": "./demo/navigation.jsx",
        "next/image": "./demo/image.jsx",
      },
    })
  ).outputFiles[0].text;
const client = await bundle("demo/checkout.jsx", "iife");
const server = await bundle("demo/payment-worker.js", "esm");
const css = await postcss([tailwind({ optimize: true })]).process(
  await fs.readFile("app/globals.css", "utf8"),
  { from: path.resolve("app/globals.css") },
);
const data = await fs.readFile("out/brasa/catalog.json", "utf8");
const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Оформление заказа · BRASA</title>
<style>${css.css}
body{background:#f6f6f7;color:#121212}main,.bar{width:min(1160px,92%);margin:auto}header{background:#fff}.bar{height:84px;display:flex;align-items:center;justify-content:space-between}.bar img{width:160px}h1{font-size:clamp(26px,4vw,36px);font-weight:800;line-height:1.15;margin:36px 0 26px}.layout{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:26px;padding-bottom:50px}fieldset,.rows{display:grid;gap:22px;min-width:0}aside{align-self:start;position:sticky;top:20px}aside>div{position:static!important}.hint,[role=alert]{padding:14px;line-height:1.45;color:#555;font-size:14px}[role=alert]{color:#ad270d}.notice{max-width:620px;margin:10vh auto;text-align:center}.notice a{display:block;color:#c73820;margin:24px}.bar a{font-weight:600}input,textarea{font-size:16px!important}@media(max-width:850px){.layout{grid-template-columns:1fr}.bar{height:70px}.bar img{width:130px}aside{position:static}}
</style></head><body><header><div class="bar"><a href="https://tynluv.github.io/brasa/"><img src="https://tynluv.github.io/brasa/brasa/logo.svg" alt="BRASA"></a><a href="https://tynluv.github.io/brasa/">← К меню</a></div></header><main id="root"></main><script>window.catalog=${data.replaceAll("<", "\\u003c")};${client.replaceAll("</script", "<\\/script")}</script></body></html>`;
await fs.mkdir("out/checkout", { recursive: true });
if (!server.includes(".checkoutHtml")) throw Error("Missing HTML placeholder");
const worker = server.replace(/\b[\w$]+\.checkoutHtml\b/, () =>
  JSON.stringify(html),
);
await fs.writeFile("out/checkout/index.mjs", worker);
console.log("Checkout worker", worker.length);
