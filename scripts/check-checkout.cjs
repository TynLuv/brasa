/* eslint-disable @typescript-eslint/no-require-imports */
// Тест выполняется в отдельном процессе. Внешняя транзакция всегда откатывается.
if (process.env.NODE_ENV === "production") throw Error("Use a test database");
const { PrismaClient } = require("@prisma/client"),
  db = new PrismaClient(),
  assert = require("node:assert/strict"),
  { randomUUID } = require("node:crypto");
const stop = new Error("rollback");
db.$transaction(
  async (tx) => {
    global.prisma = new Proxy(tx, {
      get(t, k) {
        if (k === "$transaction")
          return (f) => (Array.isArray(f) ? Promise.all(f) : f(tx));
        return t[k];
      },
    });
    const {
        reserveOrder,
        finalizeOrder,
      } = require("../shared/lib/checkout-cart.ts"),
      {
        deliverOrderMail,
        webhook,
        syncOrder,
      } = require("../shared/lib/order-events.ts");
    const { NextRequest } = require("next/server");
    const api = require("../app/api/cart/route.ts"),
      mut = require("../app/api/cart/[id]/route.ts");
    const item = await tx.productItem.findFirstOrThrow({
      where: { size: 30, pizzaType: 1 },
      include: { product: { include: { ingredient: true } } },
    });
    const extra = item.product.ingredient[0];
    let token = "";
    const add = async (ingredients = []) => {
      const response = await api.POST(
        new NextRequest("http://localhost/api/cart", {
          method: "POST",
          headers: { cookie: "cartToken=" + token },
          body: JSON.stringify({ productItemId: item.id, ingredients }),
        }),
      );
      assert.equal(response.status, 200);
      token = response.cookies.get("cartToken").value;
      return response.json();
    };
    const one = await add([extra.id]);
    const cart = await add();
    assert.equal(cart.items.length, 2);
    const fake = await mut.DELETE(
      new NextRequest("http://localhost/api/cart/1", {
        method: "DELETE",
        headers: { cookie: "cartToken=" + randomUUID() },
      }),
      { params: Promise.resolve({ id: String(one.items[0].id) }) },
    );
    assert.equal(fake.status, 404);
    const customer = {
      firstName: "Test",
      lastName: "Brasa",
      email: "mock@example.com",
      phone: "0000000000",
      address: "test address",
    };
    const ss = await reserveOrder(token, customer, cart.totalAmount);
    assert.equal(
      (await reserveOrder(token, customer, cart.totalAmount)).order.id,
      ss.order.id,
    );
    const paymentId = randomUUID();
    const url = "https://yoomoney.ru/test";
    const after = await finalizeOrder(ss, paymentId, url);
    assert.equal(after.totalAmount, 0);
    assert.equal(await tx.cartItem.count({ where: { cartId: ss.cartId } }), 0);
    const again = await add();
    await finalizeOrder(ss, paymentId, url);
    assert.equal(
      (await tx.cart.findUnique({ where: { id: ss.cartId } })).totalAmount,
      again.totalAmount,
    );
    const so = await reserveOrder(token, customer, again.totalAmount);
    await add();
    assert.equal(
      (await finalizeOrder(so, randomUUID(), url)).totalAmount,
      again.totalAmount,
    );
    const logs = [];
    const s = {
      sql: (q, p) => tx.$queryRawUnsafe(q, ...p),
      send: async (...a) => logs.push(a),
      lookup: async () => ({
        id: paymentId,
        status: "succeeded",
        paid: true,
        metadata: { order_id: String(ss.order.id) },
        amount: { currency: "RUB", value: ss.order.totalAmount.toFixed(2) },
      }),
    };
    assert.equal(await deliverOrderMail(s, ss.order.id, "payment"), "sent");
    assert.equal(await deliverOrderMail(s, ss.order.id, "payment"), "skipped");
    const cb = () =>
      webhook(
        new Request("http://localhost/api/checkout/callback", {
          method: "POST",
          body: JSON.stringify({
            event: "payment.succeeded",
            object: { id: paymentId },
          }),
        }),
        s,
      );
    for (const r of await Promise.all([cb(), cb()]))
      assert.equal(r.status, 200);
    assert.equal(await syncOrder(s, "paymentId", paymentId), "SUCCEEDED");
    assert.equal(logs.length, 2);
    assert.ok(logs[1][2].includes(extra.name));
    assert.ok(logs[0][2].includes(url));
    assert.equal(
      await deliverOrderMail(
        {
          ...s,
          send: async () => {
            throw Error("offline");
          },
        },
        so.order.id,
        "payment",
      ),
      "deferred",
    );
    throw stop;
  },
  { timeout: 90000, maxWait: 20000 },
)
  .catch((e) => {
    if (e !== stop) {
      console.log(e.message.slice(-310), e.stack.split("\n").slice(-4));
      process.exitCode = 1;
    } else
      console.log(
        "PASS cart ownership, checkout reuse, database reset, concurrent add, payment link email, repeated webhook + verified receipt, failure handling. Rolled back.",
      );
  })
  .finally(() => db.$disconnect());
