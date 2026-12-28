import { menuDish } from "@/shared/lib/menu";
import { calcCartItemTotalPrice } from "@/shared/lib/calc-cart-item-total-price";
import type { CartItemDTO } from "@/shared/services/dto/cart-dto";

export function verificationMessage(code: string) {
  const link = new URL(
    "/api/auth/verify",
    process.env.NEXTAUTH_URL || "http://localhost:3000",
  );
  link.searchParams.set("code", code);
  return "Подтвердите регистрацию в BRASA в течение суток.\n" + link.href;
}
export function paymentMessage(id: number, total: number, url: string) {
  return (
    "Заказ №" + id + " на сумму " + total + " ₽. Ссылка для оплаты\n" + url
  );
}
export function receiptMessage(id: number, items: CartItemDTO[]) {
  return [
    "Спасибо за заказ №" + id + "! Оплата получена.",
    ...items.map(
      (item) =>
        menuDish(item.productItem.product).name +
        " × " +
        item.quantity +
        " — " +
        calcCartItemTotalPrice(item) +
        " ₽",
    ),
  ].join("\n");
}
