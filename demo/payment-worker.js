// Server-only checkout for the GitHub Pages menu. Prices always come from PostgreSQL.
import { checkoutFormSchema } from "../shared/constants/checkout-form-schema";
import { paymentStatus } from "../shared/lib/payment-status";
import { z } from "zod";

const input = z.object({
  customer: checkoutFormSchema,
  total: z.number().int().positive(),
  cart: z
    .array(
      z.object({
        key: z
          .string()
          .max(180)
          .regex(/^\d+(-\d+)*$/),
        qty: z.number().int().min(1).max(99),
      }),
    )
    .min(1)
    .max(100),
});
const respond = (payload, status = 200) =>
  Response.json(payload, { status, headers: { "Cache-Control": "no-store" } });
async function sql(env, query, params) {
  const db = new URL(env.DATABASE_URL);
  if (!db.hostname.endsWith(".neon.tech"))
    throw Error("Database configuration");
  const r = await fetch("https://" + db.hostname + "/sql", {
    method: "POST",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      "Neon-Connection-String": db.href,
      "Neon-Raw-Text-Output": "true",
    },
    body: JSON.stringify({ query, params }),
  });
  if (!r.ok) throw Error("Database unavailable");
  return (await r.json()).rows;
}
async function provider(env, path, body, key) {
  if (!env.YOOKASSA_API_KEY.startsWith("test_"))
    throw Error("Test store required");
  const headers = {
    Authorization:
      "Basic " + btoa(env.YOOKASSA_STORE_ID + ":" + env.YOOKASSA_API_KEY),
  };
  if (body) {
    headers["Content-Type"] = "application/json";
    headers["Idempotence-Key"] = key;
  }
  const r = await fetch("https://api.yookassa.ru/v3/" + path, {
    method: body ? "POST" : "GET",
    headers,
    redirect: "error",
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw Error("Payment service unavailable");
  return r.json();
}
async function start(env, data, origin) {
  const ids = data.cart.map((i) => Number(i.key.split("-")[0]));
  if (ids.some((id) => !Number.isSafeInteger(id) || id > 2147483647))
    return respond({}, 400);
  const rows = await sql(
    env,
    `SELECT pi.id, pi.price, pi.size, pi."pizzaType", p.name, p."imageUrl",
  COALESCE((SELECT json_agg(json_build_object('id',i.id,'price',i.price,'name',i.name))
  FROM "_IngredientToProduct" ip JOIN "Ingredient" i ON i.id=ip."A" WHERE ip."B"=p.id),'[]') AS extras
  FROM "ProductItem" pi JOIN "Product" p ON p.id=pi."productId" WHERE pi.id=ANY($1::int[])`,
    ["{" + ids.join(",") + "}"],
  );
  const items = [];
  let total = 0;
  for (const entry of data.cart) {
    const [id, ...ids] = entry.key.split("-").map(Number);
    const v = rows.find((x) => Number(x.id) === id);
    if (!v) return respond({}, 409);
    const ingredients = JSON.parse(v.extras).filter((i) => ids.includes(i.id));
    if (ingredients.length !== ids.length) return respond({}, 409);
    const price = Number(v.price);
    total += entry.qty * (price + ingredients.reduce((s, i) => s + i.price, 0));
    items.push({
      id,
      quantity: entry.qty,
      ingredients,
      productItem: {
        id,
        price,
        size: v.size && Number(v.size),
        pizzaType: v.pizzaType && Number(v.pizzaType),
        product: { name: v.name, imageUrl: v.imageUrl },
      },
    });
  }
  if (total !== data.total) return respond({}, 409);
  const u = data.customer,
    token = crypto.randomUUID();
  const [order] = await sql(
    env,
    `INSERT INTO "Order" ("token","totalAmount","status","items","fullName","email","phone","address","comment","updatedAt")
 VALUES ($1,$2,'PENDING',$3::jsonb,$4,$5,$6,$7,$8,NOW()) RETURNING id`,
    [
      token,
      total,
      JSON.stringify(JSON.stringify(items)),
      u.firstName + " " + u.lastName,
      u.email,
      u.phone,
      u.address,
      u.comment || "",
    ],
  );
  const payment = await provider(
    env,
    "payments",
    {
      amount: { value: total.toFixed(2), currency: "RUB" },
      capture: true,
      description: "BRASA · Заказ №" + order.id,
      metadata: { order_id: String(order.id) },
      confirmation: {
        type: "redirect",
        return_url: origin + "/checkout#return=" + token,
      },
    },
    token,
  );
  const link = new URL(payment.confirmation.confirmation_url);
  if (
    !payment.test ||
    link.protocol !== "https:" ||
    !/(^|\.)(yoomoney|yookassa)\.ru$/.test(link.hostname)
  )
    throw Error("Unexpected redirect");
  await sql(
    env,
    'UPDATE "Order" SET "paymentId"=$1,"updatedAt"=NOW() WHERE id=$2 RETURNING id',
    [payment.id, order.id],
  );
  return respond({ url: link.href, token });
}
async function check(env, token) {
  if (!z.uuid().safeParse(token).success) return respond({}, 400);
  const [row] = await sql(
    env,
    'SELECT id,"totalAmount","paymentId",status FROM "Order" WHERE token=$1 AND "paymentId" IS NOT NULL LIMIT 1',
    [token],
  );
  if (!row) return respond({}, 404);
  if (row.status !== "PENDING") return respond({ status: row.status });
  const payment = await provider(
    env,
    "payments/" + encodeURIComponent(row.paymentId),
  );
  const status = paymentStatus(payment, {
    ...row,
    id: Number(row.id),
    totalAmount: Number(row.totalAmount),
  });
  if (status)
    await sql(
      env,
      `UPDATE "Order" SET status=$1,"updatedAt"=NOW() WHERE id=$2 AND status='PENDING' RETURNING id`,
      [status, row.id],
    );
  return respond({ status: status || "PENDING" });
}
const worker = {
  async fetch(req, env) {
    const { pathname, origin } = new URL(req.url);
    if (req.method === "GET" && ["/", "/checkout"].includes(pathname))
      return new Response(env.checkoutHtml, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
          "X-Frame-Options": "DENY",
        },
      });
    if (
      req.method !== "POST" ||
      req.headers.get("origin") !== origin ||
      !req.headers.get("content-type")?.startsWith("application/json")
    )
      return respond({}, 403);
    const raw = await req.text();
    if (raw.length > 16000) return respond({}, 413);
    try {
      const body = JSON.parse(raw);
      if (pathname === "/api/status") return await check(env, body.token);
      if (pathname !== "/api/order") return respond({}, 404);
      const result = input.safeParse(body);
      return result.success
        ? await start(env, result.data, origin)
        : respond({}, 400);
    } catch (e) {
      console.error(
        "Checkout",
        [
          "Database unavailable",
          "Payment service unavailable",
          "Unexpected redirect",
        ].includes(e.message)
          ? e.message
          : "request failed",
      );
      return respond({}, 502);
    }
  },
};

export default worker;
