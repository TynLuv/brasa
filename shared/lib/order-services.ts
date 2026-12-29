import { prisma } from "@/prisma/prisma-client";
import { sendEmail } from "./send-email";
import type { OrderServices } from "./order-events";
export const orderServices: OrderServices = {
  sql: (query, params) => prisma.$queryRawUnsafe<unknown[]>(query, ...params),
  send: sendEmail,
  async lookup(id) {
    const user = process.env.YOOKASSA_STORE_ID,
      pass = process.env.YOOKASSA_API_KEY;
    if (!user || !pass) throw Error("Missing YooKassa credentials");
    const response = await fetch(
      "https://api.yookassa.ru/v3/payments/" + encodeURIComponent(id),
      {
        headers: {
          Authorization:
            "Basic " + Buffer.from(user + ":" + pass).toString("base64"),
        },
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!response.ok) throw Error("YooKassa unavailable");
    return response.json();
  },
};
