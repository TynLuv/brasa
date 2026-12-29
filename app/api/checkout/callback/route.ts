import { webhook } from "@/shared/lib/order-events";
import { orderServices } from "@/shared/lib/order-services";

export async function POST(req: Request) {
  return webhook(req, orderServices);
}
