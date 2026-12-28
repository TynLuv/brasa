import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/shared/components/ui/sheet";
import { Button } from "@/shared/components/ui/button";

export function Basket({ open, onClose, cart, total, change }) {
  return (
    <Sheet
      open={open}
      onOpenChange={(visible) => {
        if (!visible) onClose();
      }}
    >
      <SheetContent aria-describedby={undefined} className="brasa-cart">
        <Order cart={cart} total={total} change={change} onClose={onClose} />
      </SheetContent>
    </Sheet>
  );
}
function Order({ cart, total, change, onClose }) {
  const checkout = () => {
    const selection = cart.map(({ key, qty }) => key + ":" + qty).join(",");
    window.location.assign(
      "https://brasa-checkout-tynluv.daringpeace2048.chatgpt.site/checkout#cart=" +
        encodeURIComponent(selection),
    );
  };
  const count = cart.reduce((n, i) => n + i.qty, 0);
  return (
    <>
      <SheetTitle className="basket-title">
        Корзина
        {count > 0 && <small>{count} шт.</small>}
      </SheetTitle>
      {!count ? (
        <div className="basket-empty">
          <img width="175" height="175" src="./menu/margherita.webp" alt="" />
          <h2>В корзине пока пусто</h2>
          <p>Выберите пиццу, бургер или готовый набор из меню.</p>
          <Button onClick={onClose}>
            <ShoppingBag size={18} />
            Выбрать блюда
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
                    <button
                      aria-label={"Удалить " + item.name}
                      onClick={() => change(item.key, -item.qty)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                  {item.description && <p>{item.description}</p>}
                  <div className="basket-line">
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
            <Button onClick={checkout}>Оформить заказ</Button>
          </div>
        </>
      )}
    </>
  );
}
