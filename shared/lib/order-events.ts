import { z } from "zod";
import { paymentStatus } from "./payment-status";
import {
  paymentMessage,
  receiptMessage,
} from "../components/shared/email-templates";

export type Sql = (
  query: string,
  params: (number | string)[],
) => Promise<unknown[]>;
export type OrderServices = {
  sql: Sql;
  lookup: (paymentId: string) => Promise<unknown>;
  send: (
    email: string,
    subject: string,
    text: string,
    key: string,
  ) => Promise<unknown>;
};
const rowSchema = z.object({
  id: z.coerce.number().int().positive(),
  totalAmount: z.coerce.number().int().positive(),
  paymentId: z.string().min(1),
  status: z.enum(["PENDING", "SUCCEEDED", "CANCELLED"]),
});
const notification = z.object({
  event: z.enum(["payment.succeeded", "payment.canceled"]),
  object: z.object({ id: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/) }),
});

export function paymentLink(value: unknown) {
  const url = new URL(z.string().parse(value));
  if (
    url.protocol !== "https:" ||
    !/(^|\.)(yoomoney|yookassa)\.ru$/.test(url.hostname)
  )
    throw Error("Invalid payment URL");
  return url.href;
}

export async function deliverOrderMail(
  s: OrderServices,
  id: number,
  kind: "payment" | "receipt",
) {
  const receipt = kind === "receipt";
  const sent = receipt ? '"receiptMailSentAt"' : '"paymentMailSentAt"';
  const lease = receipt ? '"receiptMailLease"' : '"paymentMailLease"';
  const state = receipt ? "SUCCEEDED" : "PENDING";
  const key = "brasa-" + kind + "-" + id;
  try {
    // Захват в одном UPDATE защищает от гонки между вебхуком и возвратом из ЮKassa.
    const [row] = await s.sql(
      `UPDATE "Order" SET ${lease}=NOW()+interval '2 minutes'
 WHERE id=$1 AND status='${state}' AND ${sent} IS NULL AND (${lease} IS NULL OR ${lease}<NOW())
 AND "paymentId" IS NOT NULL AND "checkoutKey" IS NOT NULL
 RETURNING email,"totalAmount",items,"paymentUrl"`,
      [id],
    );
    if (!row) return "skipped";
    const order = z
      .object({
        email: z.email(),
        totalAmount: z.coerce.number(),
        items: z.unknown(),
        paymentUrl: z.string().nullable(),
      })
      .parse(row);
    const text = receipt
      ? receiptMessage(id, order.items, order.totalAmount)
      : paymentMessage(id, order.totalAmount, paymentLink(order.paymentUrl));
    await s.send(
      order.email,
      receipt ? "Заказ №" + id + " оплачен" : "Оплатите заказ №" + id,
      text,
      key,
    );
    await s.sql(
      `UPDATE "Order" SET ${sent}=NOW(),${lease}=NULL WHERE id=$1 RETURNING id`,
      [id],
    );
    return "sent";
  } catch {
    console.error("BRASA mail pending", kind, id);
    return "deferred";
  }
}

export async function syncOrder(
  s: OrderServices,
  by: "paymentId" | "checkoutKey" | "token",
  value: string,
  event?: string,
) {
  const [row] = await s.sql(
    `SELECT id,"totalAmount","paymentId",status FROM "Order" WHERE "${by}"=$1 AND "paymentId" IS NOT NULL ORDER BY id DESC LIMIT 1`,
    [value],
  );
  if (!row) return null;
  const order = rowSchema.parse(row);
  let status = order.status;
  if (status === "PENDING") {
    const raw = await s.lookup(order.paymentId);
    const verified = paymentStatus(raw, order);
    if (!verified) {
      if (event) throw Error("Payment not verified");
      return "PENDING";
    }
    if (event && (event === "payment.succeeded") !== (verified === "SUCCEEDED"))
      throw Error("Event mismatch");
    const updated = await s.sql(
      `UPDATE "Order" SET status=$1::"OrderStatus","updatedAt"=NOW()
 WHERE id=$2 AND "paymentId"=$3 AND status='PENDING' RETURNING id`,
      [verified, order.id, order.paymentId],
    );
    if (!updated.length) return syncAfterRace(s, order.id);
    status = verified;
  }
  if (status === "SUCCEEDED") await deliverOrderMail(s, order.id, "receipt");
  return status;
}
async function syncAfterRace(s: OrderServices, id: number) {
  const [current] = await s.sql('SELECT status FROM "Order" WHERE id=$1', [id]);
  const { status } = rowSchema.pick({ status: true }).parse(current);
  if (status === "SUCCEEDED") await deliverOrderMail(s, id, "receipt");
  return status;
}

export async function webhook(req: Request, s: OrderServices) {
  const raw = await req.text();
  if (raw.length > 65536) return new Response(null, { status: 413 });
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  const n = notification.safeParse(body);
  if (!n.success) return new Response(null, { status: 400 });
  try {
    const status = await syncOrder(
      s,
      "paymentId",
      n.data.object.id,
      n.data.event,
    );
    // ЮKassa может прислать событие раньше записи paymentId. Запрашиваем повтор.
    if (!status) return new Response(null, { status: 503 });
    return Response.json({ status: "ok" });
  } catch {
    return new Response(null, { status: 503 });
  }
}
