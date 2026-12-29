import test from "node:test";
import assert from "node:assert/strict";
import {
  webhook,
  paymentLink,
  type OrderServices,
} from "../shared/lib/order-events";
import { subtract } from "../demo/cart-sync";
import { receiptMessage } from "../shared/components/shared/email-templates";

test("Возврат сохраняет добавленное количество и новые строки", () => {
  const a = { key: "4-8-3", lineId: "a", qty: 3 },
    b = { ...a, lineId: "b" };
  assert.deepEqual(
    subtract(
      [a, b],
      [{ key: "4-3-8", lineId: "a", qty: 2 }],
      [{ key: "4-8-3", qty: 2 }],
    ),
    [{ ...a, qty: 1 }, b],
  );
});
test("Ссылки на оплату допускают только HTTPS провайдера", () => {
  for (const url of [
    "http://yoomoney.ru",
    "https://yookassa.ru.example.net",
    "https://yoomoney.ru@evil.example",
  ])
    assert.throws(() => paymentLink(url));
  assert.equal(paymentLink("https://yoomoney.ru/"), "https://yoomoney.ru/");
});
test("Некорректное событие или неподтверждённая сумма не приводят к записи и отправке", async () => {
  let reads = 0;
  const services: OrderServices = {
    sql: async () => {
      reads++;
      return [{ id: 1, totalAmount: 200, paymentId: "abc", status: "PENDING" }];
    },
    lookup: async () => ({
      id: "abc",
      paid: true,
      status: "succeeded",
      metadata: { order_id: "1" },
      amount: { value: "1.00", currency: "RUB" },
    }),
    send: async () => assert.fail(),
  };
  const call = (body: string) =>
    webhook(
      new Request("https://example.org", { method: "POST", body }),
      services,
    );
  for (const s of [
    "{",
    "null",
    "{}",
    '{"event":"payment.succeeded","object":null}',
  ])
    assert.equal((await call(s)).status, 400);
  assert.equal(reads, 0);
  assert.equal(
    (
      await call(
        JSON.stringify({ event: "payment.succeeded", object: { id: "abc" } }),
      )
    ).status,
    503,
  );
  assert.equal(reads, 1);
});
test("Состав и итог сохраняются для старых и новых заказов", () => {
  const items = [
    {
      quantity: 2,
      ingredients: [{ name: "Перец", price: 30 }],
      productItem: {
        price: 100,
        size: 30,
        pizzaType: 1,
        product: { name: "Пицца" },
      },
    },
  ];
  for (const value of [
    items,
    JSON.stringify(items),
    JSON.stringify(JSON.stringify(items)),
  ])
    assert.match(
      receiptMessage(7, value, 260),
      /30 см.*Перец × 2 — 260 ₽\nИтого 260 ₽/,
    );
});
