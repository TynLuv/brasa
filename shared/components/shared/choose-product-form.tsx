import { cn } from "@/shared/lib/utils";
import React from "react";
import { Title } from "./title";
import { Button } from "../ui";

interface Props {
  imageUrl: string;
  name: string;
  description?: string;
  price: number;
  className?: string;
  loading?: boolean;
  onSubmit?: VoidFunction;
}

export const ChooseProductForm: React.FC<Props> = ({
  price,
  name,
  description,
  imageUrl,
  onSubmit,
  className,
  loading,
}) => {
  return (
    <div className={cn(className, "product-form")}>
      <div className="flex items-center justify-center flex-1 relative w-full">
        <img
          src={imageUrl}
          alt={name}
          className="relative  transition-all z-10 duration-300 w-[350px] h-[350px]"
        />
      </div>

      <div className="w-full flex flex-col justify-between">
        <Title text={name} size="md" className="font-extrabold mb-1" />
        {description && <p className="dish-desc">{description}</p>}

        <Button
          loading={loading}
          onClick={() => onSubmit?.()}
          className="h-[55px] px-10 text-base rounded-[18px] w-full mt-5"
        >
          Добавить в корзину за {price} ₽
        </Button>
      </div>
    </div>
  );
};
