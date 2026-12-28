import { prisma } from "@/prisma/prisma-client";
import { receiptMessage } from "@/shared/components/shared/email-templates";
import { mailConfigured, sendEmail } from "@/shared/lib/send-email";
import { paymentStatus } from "@/shared/lib/payment-status";
import { CartItemDTO } from "@/shared/services/dto/cart-dto";
import axios from "axios";
import { z } from "zod";

export async function POST(req: Request) {
  const notification = z
    .object({
      event: z.enum(["payment.succeeded", "payment.canceled"]),
      object: z.object({ id: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/) }),
    })
    .safeParse(await req.json().catch(() => null));
  if (!notification.success) return new Response(null, { status: 400 });
  const username = process.env.YOOKASSA_STORE_ID;
  const password = process.env.YOOKASSA_API_KEY;
  if (!username || !password) return new Response(null, { status: 503 });
  const paymentId = notification.data.object.id;
  const order = await prisma.order.findFirst({
    where: { paymentId, status: "PENDING" },
  });
  if (!order) return Response.json({ status: "ignored" });
  const result = await axios
    .get("https://api.yookassa.ru/v3/payments/" + paymentId, {
      auth: { username, password },
      timeout: 10000,
      maxRedirects: 0,
    })
    .catch(() => null);
  if (!result) return new Response(null, { status: 502 });
  const status = paymentStatus(result.data, order);
  if (!status) return new Response(null, { status: 409 });
  const updated = await prisma.order.updateMany({
    where: { id: order.id, paymentId, status: "PENDING" },
    data: { status },
  });
  if (updated.count && status === "SUCCEEDED" && mailConfigured()) {
    const items = JSON.parse(order.items as string) as CartItemDTO[];
    await sendEmail(
      order.email,
      "Заказ оплачен",
      receiptMessage(order.id, items),
    ).catch(() => console.error("Receipt email failed"));
  }
  return Response.json({ status: "ok" });
}
