"use client";

import { cn } from "cn";
import React from "react";
import { Button } from "../ui";
import { ShoppingCart } from "lucide-react";
import { CartDrawer } from "./cart-drawer";
import { useCartStore } from "@/shared/store";
import { useShallow } from "zustand/react/shallow";

interface Props {
  className?: string;
}

export const CartButton: React.FC<Props> = ({ className }) => {
  const [totalAmount, items, loading] = useCartStore(
    useShallow((state) => [state.totalAmount, state.items, state.loading]),
  );
  return (
    <CartDrawer>
      <Button
        aria-label="Корзина"
        loading={loading}
        className={cn(
          "rounded-full h-[45px] gap-2 px-3 sm:px-5 font-bold",
          className,
        )}
      >
        <ShoppingCart size={18} />
        {totalAmount ? (
          totalAmount + " ₽"
        ) : (
          <span className="hidden sm:inline">Корзина</span>
        )}
        <span className="rounded-full bg-white text-primary min-w-5">
          {items.reduce((sum, item) => sum + item.quantity, 0)}
        </span>
      </Button>
    </CartDrawer>
  );
};
