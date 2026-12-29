import { prisma } from "../prisma/prisma-client";
import { orderServices } from "../shared/lib/order-services";
import { deliverOrderMail, syncOrder } from "../shared/lib/order-events";

async function reconcile() {
  const id = Number(process.argv[2]);
  if (!Number.isSafeInteger(id) || id < 1) throw Error("Укажите номер заказа");
  const order = await prisma.order.findUniqueOrThrow({ where: { id } });
  if (!order.paymentId || !order.checkoutKey)
    throw Error("Нет связанного платежа нового формата");
  const status = await syncOrder(orderServices, "paymentId", order.paymentId);
  if (status === "PENDING" && !order.paymentMailSentAt) {
    const payment = await orderServices.lookup(order.paymentId);
    if (
      payment &&
      typeof payment === "object" &&
      "status" in payment &&
      payment.status === "pending"
    )
      await deliverOrderMail(orderServices, id, "payment");
  }
  const updated = await prisma.order.findUniqueOrThrow({ where: { id } });
  console.log(id, updated.status, {
    paymentSent: !!updated.paymentMailSentAt,
    receiptSent: !!updated.receiptMailSentAt,
  });
  if (
    (updated.status === "PENDING" && !updated.paymentMailSentAt) ||
    (updated.status === "SUCCEEDED" && !updated.receiptMailSentAt)
  )
    process.exitCode = 2;
}
reconcile()
  .catch(() => {
    console.error("Проверьте номер заказа, подключение и ключи магазина");
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
