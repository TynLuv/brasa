import { useState } from "react";
import {
  ArrowLeft,
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/shared/components/ui/sheet";
import { Button } from "@/shared/components/ui/button";

export function Basket({ open, onClose, cart, total, change, clear }) {
  return (
    <Sheet
      open={open}
      onOpenChange={(visible) => {
        if (!visible) onClose();
      }}
    >
      <SheetContent aria-describedby={undefined} className="brasa-cart">
        <Order
          cart={cart}
          total={total}
          change={change}
          clear={clear}
          onClose={onClose}
        />
      </SheetContent>
    </Sheet>
  );
}
function Order({ cart, total, change, clear, onClose }) {
  const [step, setStep] = useState("cart");
  const [amount, setAmount] = useState(0);
  const review = step === "review";
  const done = step === "done";
  const count = cart.reduce((n, i) => n + i.qty, 0);
  return (
    <>
      <SheetTitle className="basket-title">
        {review ? (
          <button aria-label="Назад" onClick={() => setStep("cart")}>
            <ArrowLeft />
          </button>
        ) : null}
        {done ? "Готово" : review ? "Проверка заказа" : "Корзина"}
        {count > 0 && <small>{count} шт.</small>}
      </SheetTitle>
      {!count ? (
        <div className="basket-empty">
          {done ? (
            <div className="basket-check">
              <Check size={42} />
            </div>
          ) : (
            <img width="175" height="175" src="./menu/margherita.webp" alt="" />
          )}
          <h2>{done ? "Тестовый заказ оформлен" : "В корзине пока пусто"}</h2>
          <p>
            {done
              ? "Сумма заказа " +
                amount +
                " ₽. Деньги не списаны, заказ в ресторан не отправлен."
              : "Выберите пиццу, бургер или готовый набор из меню."}
          </p>
          <Button onClick={onClose}>
            <ShoppingBag size={18} />
            {done ? "Вернуться в меню" : "Выбрать блюда"}
          </Button>
        </div>
      ) : (
        <>
          <div className="basket-items">
            {cart.map((item) => (
              <div key={item.key} className="basket-row">
                <img width="88" height="88" src={item.imageUrl} alt="" />
                <div>
                  <div className="basket-line">
                    <strong>{item.name}</strong>
                    {!review && (
                      <button
                        aria-label={"Удалить " + item.name}
                        onClick={() => change(item.key, -item.qty)}
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                  {item.description && <p>{item.description}</p>}
                  <div className="basket-line">
                    {review ? (
                      <span>
                        {item.qty} × {item.price} ₽
                      </span>
                    ) : (
                      <div className="basket-qty">
                        <button
                          aria-label="Уменьшить"
                          onClick={() => change(item.key, -1)}
                        >
                          <Minus size={16} />
                        </button>
                        {item.qty}
                        <button
                          aria-label="Увеличить"
                          disabled={item.qty >= 99}
                          onClick={() => change(item.key, 1)}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    )}
                    <b>{item.price * item.qty} ₽</b>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="basket-bottom">
            <div className="basket-line">
              <strong>Итого</strong>
              <strong>{total} ₽</strong>
            </div>
            {review && (
              <p>
                Демонстрация оплаты без банковской карты. Деньги не спишутся,
                заказ останется в браузере.
              </p>
            )}
            <Button
              onClick={() => {
                if (review) {
                  setAmount(total);
                  setStep("done");
                  clear();
                } else setStep("review");
              }}
            >
              {review ? "Пробная оплата · " + total + " ₽" : "Оформить заказ"}
            </Button>
          </div>
        </>
      )}
    </>
  );
}
