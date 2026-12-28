import { z } from "zod";

const paymentSchema = z.object({
  id: z.string(),
  status: z.enum(["succeeded", "canceled"]),
  paid: z.boolean(),
  amount: z.object({ currency: z.literal("RUB"), value: z.string() }),
  metadata: z.object({ order_id: z.string() }),
});

export function paymentStatus(
  raw: unknown,
  order: { id: number; paymentId: string | null; totalAmount: number },
) {
  const result = paymentSchema.safeParse(raw);
  if (!result.success) return null;
  const payment = result.data;
  if (
    payment.id !== order.paymentId ||
    payment.metadata.order_id !== String(order.id) ||
    payment.amount.value !== order.totalAmount.toFixed(2)
  )
    return null;
  if (payment.status === "succeeded" && payment.paid) return "SUCCEEDED";
  if (payment.status === "canceled" && !payment.paid) return "CANCELLED";
  return null;
}
