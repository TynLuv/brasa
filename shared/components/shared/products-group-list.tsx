"use client";

import React from "react";
import { cn } from "@/shared/lib/utils";
import { ProductCard } from "./product-card";
import { ProductWithRelations } from "@/@types/prisma";

interface Props {
  title: string;
  comboPrices?: Record<string, number>;
  items: ProductWithRelations[];
  categoryId: number;
  className?: string;
  listClassName?: string;
}

export const ProductsGroupList: React.FC<Props> = ({
  title,
  comboPrices,
  items,
  listClassName,
  categoryId,
  className,
}) => {
  return (
    <div className={cn("course", className)} id={title}>
      <h2>
        {title} <sup>{items.length}</sup>
      </h2>
      <div className={cn("dishes", listClassName)}>
        {items
          ?.filter((product) => product.items && product.items.length > 0)
          ?.map((product, index) => (
            <ProductCard
              eager={title === "Пиццы" && index < 4}
              key={`${categoryId}-${product.id}`}
              id={product.id}
              name={product.name}
              imageUrl={product.imageUrl}
              price={product.items[0].price}
              comboPrices={comboPrices}
              variantId={
                product.items[0].pizzaType ? product.items[0].id : undefined
              }
              multiple={product.items.length > 1}
            />
          ))}
      </div>
    </div>
  );
};
