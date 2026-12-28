"use client";

import { menuDish } from "@/shared/lib/menu";
import React from "react";
import toast from "react-hot-toast";
import { useShallow } from "zustand/react/shallow";
import { ProductWithRelations } from "@/@types/prisma";
import { useCartStore } from "@/shared/store";
import { ChoosePizzaForm } from "./choose-pizza-form";
import { ChooseProductForm } from "./choose-product-form";

interface Props {
  product: ProductWithRelations;
  onSubmit?: VoidFunction;
}

export const ProductForm: React.FC<Props> = ({
  product,
  onSubmit: _onSubmit,
}) => {
  const [addCartItem, loading] = useCartStore(
    useShallow((state) => [state.addCartItem, state.loading]),
  );

  const dish = menuDish(product);
  const firstItem = product.items[0];
  const isPizzaForm = Boolean(firstItem?.pizzaType);

  const onSubmit = async (productItemId?: number, ingredients?: number[]) => {
    try {
      const itemId =
        typeof productItemId === "number" ? productItemId : firstItem.id;

      await addCartItem({
        productItemId: itemId,
        ingredients,
      });

      toast.success("В корзине — " + dish.name);
      _onSubmit?.();
    } catch (err) {
      toast.error("Не удалось добавить товар в корзину");
      console.error(err);
    }
  };

  if (isPizzaForm) {
    return (
      <ChoosePizzaForm
        imageUrl={dish.imageUrl}
        name={dish.name}
        description={dish.description}
        ingredients={product.ingredient || []}
        items={product.items}
        onSubmit={onSubmit}
        loading={loading}
      />
    );
  }

  return (
    <ChooseProductForm
      imageUrl={dish.imageUrl}
      name={dish.name}
      description={dish.description}
      onSubmit={() => onSubmit()}
      price={firstItem.price}
      loading={loading}
    />
  );
};
