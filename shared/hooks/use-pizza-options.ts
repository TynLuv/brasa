import { useSearchParams } from "next/navigation";
import { getAvailablePizzaSizes } from "@/shared/lib/get-available-pizza-sizes";
import { PizzaSize, PizzaType } from "../constants/pizza";
import React from "react";
import { Variant } from "../components/shared/group-variants";
import { useSet } from "react-use";
import { ProductItem } from "@prisma/client";

interface ReturnProps {
  size: PizzaSize;
  type: PizzaType;
  selectedIngredients: Set<number>;
  availableSizes: Variant[];
  currentItemId?: number;
  setSize: (size: PizzaSize) => void;
  setType: (size: PizzaType) => void;
  addIngredient: (id: number) => void;
}

export const usePizzaOptions = (items: ProductItem[]): ReturnProps => {
  const params = useSearchParams();
  const initial =
    items.find((item) => item.id === Number(params.get("variant"))) ?? items[0];
  const [size, setSize] = React.useState<PizzaSize>(
    (initial?.size ?? 20) as PizzaSize,
  );
  const [type, setType] = React.useState<PizzaType>(
    (initial?.pizzaType ?? 1) as PizzaType,
  );
  const [selectedIngredients, { toggle: addIngredient }] = useSet(
    new Set<number>([]),
  );

  const availableSizes = getAvailablePizzaSizes(type, items);

  const currentItemId = items.find(
    (item) => item.pizzaType === type && item.size === size,
  )?.id;

  React.useEffect(() => {
    const isAvailableSize = availableSizes?.find(
      (item) => Number(item.value) === size && !item.disabled,
    );
    const availableSize = availableSizes?.find((item) => !item.disabled);

    if (!isAvailableSize && availableSize) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSize(Number(availableSize.value) as PizzaSize);
    }
  }, [availableSizes, size]);

  return {
    size,
    type,
    selectedIngredients,
    availableSizes,
    currentItemId,
    setSize,
    setType,
    addIngredient,
  };
};
