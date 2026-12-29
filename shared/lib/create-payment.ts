import { PaymentData } from "@/@types/yookassa";
import axios from "axios";

interface Props {
  description: string;
  orderId: number;
  amount: number;
  checkoutKey: string;
}

export async function createPayment(details: Props) {
  const { data } = await axios.post<PaymentData>(
    "https://api.yookassa.ru/v3/payments",
    {
      amount: {
        value: details.amount.toFixed(2),
        currency: "RUB",
      },

      capture: true,
      description: details.description,
      metadata: {
        order_id: details.orderId,
      },
      confirmation: {
        type: "redirect",
        return_url: new URL(
          "/api/checkout/return?key=" + details.checkoutKey,
          process.env.YOOKASSA_CALLBACK_URL,
        ).href,
      },
    },
    {
      timeout: 10000,
      maxRedirects: 0,
      auth: {
        username: process.env.YOOKASSA_STORE_ID as string,
        password: process.env.YOOKASSA_API_KEY as string,
      },
      headers: {
        "Content-Type": "application/json",
        "Idempotence-Key": details.checkoutKey,
      },
    },
  );

  return data;
}
