import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { Toaster, toast } from "react-hot-toast";
import { Basket } from "./basket";
import { ShoppingCart } from "lucide-react";
import { Container } from "@/shared/components/shared/container";
import { TopBar } from "@/shared/components/shared/top-bar";
import { RestaurantReels } from "@/shared/components/shared/restaurant-reels";
import { ProductsGroupList } from "@/shared/components/shared/products-group-list";
import { SearchInput } from "@/shared/components/shared/search-input";
import { Favorites } from "@/shared/components/shared/favorites";
import { ChoosePizzaForm } from "@/shared/components/shared/choose-pizza-form";
import { ChooseProductForm } from "@/shared/components/shared/choose-product-form";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { menuDish } from "@/shared/lib/menu";
import { catalog, products, filtered } from "./catalog";
import { useSearchParams, push } from "./navigation";

import { storage, readCart, syncCart } from "./cart-sync";
function App() {
  const params = useSearchParams(),
    groups = filtered(params);
  const [cart, setCart] = useState(readCart);
  const [open, setOpen] = useState(false);
  const product = products().find((p) => p.id === Number(params.get("dish")));
  const dish = product && menuDish(product);
  const total = cart.reduce((sum, i) => sum + i.qty * i.price, 0);
  useEffect(() => {
    const reconcile = () => {
      setCart(readCart());
      syncCart(setCart).catch(() =>
        toast.error("Не удалось обновить корзину. Обновите страницу."),
      );
    };
    const changed = (e) => {
      if (e.key === storage) setCart(readCart());
    };
    const restore = (e) => {
      if (e.persisted) {
        setOpen(false);
        reconcile();
      }
    };
    const visible = () => {
      if (document.visibilityState === "visible") reconcile();
    };
    void syncCart(setCart).catch(() =>
      toast.error("Не удалось обновить корзину. Обновите страницу."),
    );
    window.addEventListener("pageshow", restore);
    window.addEventListener("storage", changed);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("storage", changed);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);
  function save(items) {
    try {
      localStorage.setItem(storage, JSON.stringify(items));
    } catch {
      toast.error("Хранение данных отключено");
    }
    setCart(items);
  }
  function close() {
    params.delete("dish");
    params.delete("variant");
    history.replaceState(
      null,
      "",
      location.pathname + (params.size ? "?" + params : ""),
    );
    window.dispatchEvent(new Event("popstate"));
  }
  function change(key, delta) {
    save(
      cart
        .map((i) =>
          i.key === key ? { ...i, qty: Math.min(99, i.qty + delta) } : i,
        )
        .filter((i) => i.qty > 0),
    );
  }
  function add(id, extras = []) {
    const v = product.items.find((i) => i.id === id) ?? product.items[0];
    const selected = product.ingredient.filter((i) => extras.includes(i.id));
    const key = [v.id, ...selected.map((i) => i.id)].join("-");
    const description = [
      v.size &&
        v.size +
          " см, " +
          (v.pizzaType === 1 ? "традиционное" : "тонкое") +
          " тесто",
      ...selected.map((i) => i.name),
    ]
      .filter(Boolean)
      .join(", ");
    const price = v.price + selected.reduce((sum, i) => sum + i.price, 0);
    if (cart.some((i) => i.key === key)) change(key, 1);
    else
      save([
        ...cart,
        {
          key,
          lineId: crypto.randomUUID(),
          price,
          name: dish.name,
          imageUrl: dish.imageUrl,
          description,
          qty: 1,
        },
      ]);
    toast.success("В корзине — " + dish.name);
    close();
  }
  return (
    <>
      <Toaster />
      <header className="mast">
        <Container className="mast-row">
          <a href="./" className="wordmark" aria-label="BRASA — на главную">
            <span className="sr-only">BRASA</span>
          </a>
          <div className="lookup">
            <SearchInput />
          </div>
          <div className="flex items-center gap-2">
            <Favorites />
            <Button
              aria-label="Корзина"
              onClick={() => {
                toast.remove();
                setOpen(true);
              }}
              className="rounded-full h-[45px] gap-2 px-3 sm:px-5 font-bold"
            >
              <ShoppingCart size={18} />
              {total ? total + " ₽" : "Корзина"}
            </Button>
          </div>
        </Container>
      </header>
      <Container>
        <h1 className="sr-only">BRASA — меню ресторана</h1>
        <RestaurantReels reels={catalog.reels} />
      </Container>
      <TopBar categories={groups.map(({ id, name }) => ({ id, name }))} />
      <Container className="pb-14">
        {groups.map((g) => (
          <ProductsGroupList
            key={g.id}
            categoryId={g.id}
            title={g.name}
            items={g.products}
            comboPrices={catalog.prices}
          />
        ))}
        {!groups.length && (
          <div className="py-16 text-center">
            <h2>Блюд с такими параметрами нет</h2>
            <button className="underline" onClick={() => push("/")}>
              Сбросить фильтры
            </button>
          </div>
        )}
      </Container>
      <footer>
        <Container className="flex flex-wrap gap-3 justify-between py-8">
          <strong>BRASA · Городской ресторан</strong>
          <a href="https://github.com/TynLuv/brasa/tree/main">
            Проект на GitHub ↗
          </a>
        </Container>
      </footer>
      <Dialog
        open={!!product}
        onOpenChange={(v) => {
          if (!v) close();
        }}
      >
        {product && (
          <DialogContent
            aria-describedby={undefined}
            className="product-dialog p-0 w-[1000px]"
          >
            <DialogTitle className="sr-only">{dish.name}</DialogTitle>
            {product.items[0].pizzaType ? (
              <ChoosePizzaForm
                key={product.id}
                {...dishProps(dish)}
                items={product.items}
                ingredients={product.ingredient}
                onSubmit={add}
              />
            ) : (
              <ChooseProductForm
                {...dishProps(dish)}
                price={product.items[0].price}
                onSubmit={() => add()}
              />
            )}
          </DialogContent>
        )}
      </Dialog>
      <Basket
        open={open}
        onClose={() => setOpen(false)}
        cart={cart}
        total={total}
        change={change}
      />
    </>
  );
}
function dishProps({ name, description, imageUrl }) {
  return { name, description, imageUrl };
}
const root = createRoot(document.getElementById("root"));
fetch("./catalog.json")
  .then((r) => r.json())
  .then((data) => {
    Object.assign(catalog, data);
    root.render(<App />);
  })
  .catch(() =>
    root.render(
      <p>
        Не удалось загрузить меню. <a href="./">Обновить</a>
      </p>,
    ),
  );
