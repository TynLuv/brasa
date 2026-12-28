"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Slider } from "radix-ui";
import { DialogTitle } from "../ui/dialog";
import { useIngredients } from "@/shared/hooks/use-ingredients";
import { Check } from "lucide-react";

const groups = ["pizzaTypes", "sizes", "ingredients"] as const;
export const filterKeys = [...groups, "priceFrom", "priceTo"];
const limit = 1000;
export function Filters({ onDone }: { onDone: () => void }) {
  const params = useSearchParams(),
    router = useRouter();
  const { ingredients, loading } = useIngredients();
  const [prices, setPrices] = useState([
    params.get("priceFrom") || "0",
    params.get("priceTo") || String(limit),
  ]);
  const [low, high] = prices.map(Number);
  const invalid = low > high || low < 0 || high > limit || prices.includes("");
  function apply(data?: FormData) {
    const next = new URLSearchParams(params);
    filterKeys.forEach((k) => next.delete(k));
    if (data) {
      for (const key of groups) {
        const values = data.getAll(key);
        if (values.length) next.set(key, values.join(","));
      }
      if (low > 0) next.set("priceFrom", String(low));
      if (high < limit) next.set("priceTo", String(high));
    }
    onDone();
    router.push(next.size ? "/?" + next : "/", { scroll: false });
  }
  function choice(key: string, value: string, label: string) {
    return (
      <label key={value}>
        <input
          className="sr-only"
          type="checkbox"
          name={key}
          value={value}
          defaultChecked={params.get(key)?.split(",").includes(value)}
        />
        <Check size={14} />
        {label}
      </label>
    );
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!invalid) apply(new FormData(event.currentTarget));
      }}
    >
      <DialogTitle className="filter-title">Фильтры</DialogTitle>
      <div className="filter-body scrollbar">
        <fieldset>
          <legend>Цена, ₽</legend>
          <div className="price-inputs">
            {prices.map((price, i) => (
              <label key={i}>
                {i ? "до" : "от"}
                <input
                  type="number"
                  min="0"
                  max={limit}
                  value={price}
                  required
                  onChange={(e) =>
                    setPrices(
                      prices.map((v, j) => (i === j ? e.target.value : v)),
                    )
                  }
                />
              </label>
            ))}
          </div>
          <Slider.Root
            className="price-track"
            min={0}
            max={limit}
            step={5}
            value={invalid ? [0, limit] : [low, high]}
            onValueChange={(values) => setPrices(values.map(String))}
          >
            <Slider.Track>
              <Slider.Range />
            </Slider.Track>
            <Slider.Thumb aria-label="Минимальная цена" />
            <Slider.Thumb aria-label="Максимальная цена" />
          </Slider.Root>
          {invalid && (
            <p role="alert" className="text-primary text-sm">
              Укажите диапазон от 0 до 1000 ₽ по возрастанию.
            </p>
          )}
        </fieldset>
        <fieldset>
          <legend>Тесто пиццы</legend>
          <div className="chips">
            {choice("pizzaTypes", "1", "Традиционное")}
            {choice("pizzaTypes", "2", "Тонкое")}
          </div>
        </fieldset>
        <fieldset>
          <legend>Диаметр пиццы</legend>
          <div className="chips">
            {[20, 30, 40].map((s) => choice("sizes", String(s), s + " см"))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Добавки к пицце</legend>
          <div className="chips">
            {loading
              ? "Загружаем…"
              : ingredients.map((item) =>
                  choice("ingredients", String(item.id), item.name),
                )}
          </div>
        </fieldset>
      </div>
      <div className="filter-actions">
        <button type="button" onClick={() => apply()}>
          Сбросить
        </button>
        <button
          type="submit"
          className="menu-link"
          disabled={invalid || loading}
        >
          Показать блюда
        </button>
      </div>
    </form>
  );
}
