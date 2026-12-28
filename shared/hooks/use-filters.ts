import { useSearchParams } from "next/navigation";
import { useSet } from "react-use";
import React from "react";

export interface PriceProps {
  priceFrom?: number; // Исправлено: priceFrom вместо priceForm
  priceTo?: number;
}

export interface QueryFilters extends PriceProps {
  pizzaTypes: string; // Исправлено: множественное число s
  sizes: string;
  ingredients: string;
}

export interface Filters {
  sizes: Set<string>;
  pizzaTypes: Set<string>; // Исправлено: множественное число s
  selectedIngredients: Set<string>;
  prices: PriceProps;
}

interface ReturnProps extends Filters {
  // Исправлено: теперь принимает объект целиком, как этого требует RangeSlider и инпуты в Filters.tsx
  setPrices: React.Dispatch<React.SetStateAction<PriceProps>>;
  setPizzaTypes: (value: string) => void;
  setSizes: (value: string) => void;
  toggleIngredients: (value: string) => void;
}

export const useFilters = (): ReturnProps => {



  const searchParams = useSearchParams();


  const [selectedIngredients, { toggle: toggleIngredients }] = useSet(
    new Set<string>(searchParams.get('ingredients')?.split(',') || [])
  );


  const [sizes, { toggle: toggleSizes }] = useSet(
    new Set<string>(searchParams.get('sizes')?.split(',') || [])
  );


  const [pizzaTypes, { toggle: togglePizzaTypes }] = useSet(
    new Set<string>(searchParams.get('pizzaTypes')?.split(',') || [])
  );


  const [prices, setPrices] = React.useState<PriceProps>({
    priceFrom: searchParams.get('priceFrom') ? Number(searchParams.get('priceFrom')) : undefined,
    priceTo: searchParams.get('priceTo') ? Number(searchParams.get('priceTo')) : undefined,
  });

  return {
    sizes,
    pizzaTypes,
    selectedIngredients,
    prices,
    setPrices, // Передаем функцию обновления объекта цен напрямую
    setPizzaTypes: togglePizzaTypes,
    setSizes: toggleSizes,
    toggleIngredients // Возвращаем под тем именем, которое используется в Filters.tsx
  };
};
