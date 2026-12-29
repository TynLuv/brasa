import { NextRequest, NextResponse } from "next/server";
import { syncOrder } from "@/shared/lib/order-events";
import { orderServices } from "@/shared/lib/order-services";
export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("key");
  if (!key || !/^[a-f0-9]{64}$/.test(key))
    return new Response(null, { status: 400 });
  const status = await syncOrder(orderServices, "checkoutKey", key).catch(
    () => null,
  );
  const back = new URL("/", req.url);
  back.searchParams.set("payment", status || "PENDING");
  return NextResponse.redirect(back);
}
