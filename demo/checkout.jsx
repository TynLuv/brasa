import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { checkoutFormSchema } from "../shared/constants/checkout-form-schema";
import { CheckoutPersonalForm } from "../shared/components/shared/checkout/checkout-personal-form";
import { CheckoutSidebar } from "../shared/components/shared/checkout-sidebar";
import { CheckoutItem } from "../shared/components/shared/checkout-item";
import { WhiteBlock } from "../shared/components/shared/white-block";
import {
  FormInput,
  FormTextarea,
} from "../shared/components/shared/form-components";
import { menuDish } from "../shared/lib/menu";
import { Button } from "../shared/components/ui/button";
const menu = "https://tynluv.github.io/brasa/";
const root = createRoot(document.getElementById("root"));
const hash = new URLSearchParams(location.hash.slice(1));
const checkoutKey = hash.get("key") || crypto.randomUUID();
function readCart() {
  const entries = (hash.get("cart") || "").split(",").filter(Boolean);
  const products = window.catalog.menu.flatMap((g) => g.products);
  return entries.flatMap((row) => {
    const [key, count] = row.split(":"),
      qty = Number(count);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) return [];
    const [id, ...ids] = key.split("-").map(Number);
    const p = products.find((product) =>
      product.items.some((v) => v.id === id),
    );
    if (!p) return [];
    const v = p.items.find((item) => item.id === id);
    const ingredients = p.ingredient.filter((i) => ids.includes(i.id));
    const dish = menuDish(p);
    return [
      {
        key,
        qty,
        name: dish.name,
        image: menu + dish.imageUrl.slice(1),
        price: v.price + ingredients.reduce((s, i) => s + i.price, 0),
        details: [
          v.size &&
            v.size +
              " см, " +
              (v.pizzaType === 1 ? "традиционное" : "тонкое") +
              " тесто",
          ...ingredients.map((i) => i.name),
        ]
          .filter(Boolean)
          .join(", "),
      },
    ];
  });
}
async function request(path, data) {
  const r = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!r.ok)
    throw Error(
      r.status === 409
        ? "Изменилась цена или состав. Заново выберите блюда в меню."
        : "Сервис оплаты недоступен. Попробуйте ещё раз.",
    );
  return r.json();
}
function Result({ token }) {
  const [status, setStatus] = useState("checking");
  const refresh = () =>
    request("status", { token })
      .then((d) => setStatus(d.status))
      .catch(() => setStatus("error"));
  useEffect(() => {
    request("status", { token })
      .then((d) => setStatus(d.status))
      .catch(() => setStatus("error"));
  }, [token]);
  return (
    <section className="notice">
      <h1>
        {
          {
            checking: "Проверяем оплату…",
            SUCCEEDED: "ЮKassa подтвердила тестовую оплату",
            CANCELLED: "Платёж отменён",
            PENDING: "Ожидаем подтверждение ЮKassa",
            error: "Не удалось проверить оплату",
          }[status]
        }
      </h1>
      {["error", "PENDING"].includes(status) && (
        <Button onClick={refresh}>Проверить ещё раз</Button>
      )}
      <a href={menu}>Вернуться в меню</a>
    </section>
  );
}
function Checkout() {
  const [items, setItems] = useState(readCart);
  const [error, setError] = useState("");
  const form = useForm({ resolver: zodResolver(checkoutFormSchema) });
  const total = items.reduce((s, i) => s + i.qty * i.price, 0);
  const submitting = form.formState.isSubmitting;
  async function pay(customer) {
    setError("");
    try {
      const { url, token } = await request("order", {
        checkoutKey,
        customer,
        total,
        cart: items.map(({ key, qty }) => ({ key, qty })),
      });
      history.replaceState(null, "", "/checkout#return=" + token);
      location.assign(url);
    } catch (e) {
      setError(e.message);
    }
  }
  if (!items.length)
    return (
      <section className="notice">
        <h1>Корзина пустая</h1>
        <a href={menu}>Выбрать блюда</a>
      </section>
    );
  return (
    <>
      <h1>Оформление заказа</h1>
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(pay)} className="layout">
          <fieldset disabled={submitting}>
            <WhiteBlock title="1. Корзина">
              <div className="rows">
                {items.map((item, i) => (
                  <CheckoutItem
                    key={item.key}
                    name={item.name}
                    imageUrl={item.image}
                    details={item.details}
                    price={item.price * item.qty}
                    quantity={item.qty}
                    onClickCountButton={(type) =>
                      setItems(
                        items.map((v, j) =>
                          j === i
                            ? {
                                ...v,
                                qty: Math.max(
                                  1,
                                  Math.min(
                                    99,
                                    v.qty + (type === "plus" ? 1 : -1),
                                  ),
                                ),
                              }
                            : v,
                        ),
                      )
                    }
                    onClickRemove={() =>
                      setItems(items.filter((v) => v.key !== item.key))
                    }
                  />
                ))}
              </div>
            </WhiteBlock>
            <CheckoutPersonalForm />
            <WhiteBlock title="3. Адрес доставки">
              <div className="rows">
                <FormInput name="address" placeholder="Улица, дом, квартира" />
                <FormTextarea
                  name="comment"
                  placeholder="Комментарий к заказу"
                />
              </div>
            </WhiteBlock>
          </fieldset>
          <aside>
            <CheckoutSidebar totalAmount={total} loading={submitting} />
            <p className="hint">
              Тестовый магазин ЮKassa. Используйте вымышленные данные и тестовую
              карту. Доставки и списания денег нет.
            </p>
            {error && <p role="alert">{error}</p>}
          </aside>
        </form>
      </FormProvider>
    </>
  );
}
window.addEventListener("pageshow", (e) => {
  if (e.persisted && location.hash.startsWith("#return=")) location.reload();
});
root.render(
  hash.has("return") ? <Result token={hash.get("return")} /> : <Checkout />,
);
