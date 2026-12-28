import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { paymentStatus } from "../shared/lib/payment-status";
import { specials } from "../shared/constants/specials";
import { menuDish } from "../shared/lib/menu";
import { calcCartItemTotalPrice } from "../shared/lib/calc-cart-item-total-price";
import type { CartItemDTO } from "../shared/services/dto/cart-dto";

test("У специальных позиций есть фото и цена", () => {
  for (const dish of specials) {
    const item = menuDish({ name: dish.name, imageUrl: "" });
    assert.ok(
      dish.price > 0 && existsSync("public" + item.imageUrl),
      dish.name,
    );
  }
});
test("Добавки учитываются для каждой порции", () => {
  const item = {
    productItem: { price: 300 },
    ingredients: [{ price: 55 }, { price: 30 }],
    quantity: 2,
  } as CartItemDTO;
  assert.equal(calcCartItemTotalPrice(item), 770);
});
const order = { paymentId: "test", totalAmount: 400, id: 9 };
const paid = {
  id: "test",
  amount: { value: "400.00", currency: "RUB" },
  metadata: { order_id: "9" },
  status: "succeeded",
  paid: true,
};
test("Провайдер подтвердил оплату или отмену", () => {
  assert.equal(paymentStatus(paid, order), "SUCCEEDED");
  assert.equal(
    paymentStatus({ ...paid, status: "canceled", paid: false }, order),
    "CANCELLED",
  );
});
test("Не принимаем неверные реквизиты или промежуточный статус", () => {
  for (const patch of [
    { id: "other" },
    { metadata: { order_id: "10" } },
    { paid: false },
    { amount: { currency: "RUB", value: "1.00" } },
    { amount: { currency: "EUR", value: "400.00" } },
    { status: "pending" },
  ])
    assert.equal(paymentStatus({ ...paid, ...patch }, order), null);
});

import { brasaEmail } from "../shared/lib/send-email";
import { verificationMessage } from "../shared/components/shared/email-templates";
import nodemailer from "nodemailer";

test("Два адресата получают разные ссылки BRASA без раскрытия чужой почты", async () => {
  const transport = nodemailer.createTransport({ jsonTransport: true });
  const recipients = ["first@example.com", "second@example.net"];
  for (const [i, to] of recipients.entries()) {
    const code = String(i).repeat(64);
    const payload = brasaEmail(
      to,
      "Подтвердите почту",
      verificationMessage(code),
      "restaurant@example.org",
    );
    const info = await transport.sendMail(payload);
    const mail = JSON.parse(info.message.toString());
    assert.equal(mail.from.name, "BRASA");
    assert.equal(mail.subject, "BRASA — Подтвердите почту");
    assert.equal(mail.to[0].address, to);
    assert.ok(mail.html.includes("code=" + code));
    assert.ok(!mail.html.includes(recipients[1 - i]));
  }
});
test("В одном подтверждении допускается только один адрес", () => {
  assert.throws(() =>
    brasaEmail(
      "a@example.com,b@example.com",
      "BRASA",
      "test",
      "from@example.com",
    ),
  );
});
