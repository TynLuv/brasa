"use client";

import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";
import React from "react";
import { useRouter } from "next/navigation";
import { ProductWithRelations } from "@/@types/prisma";
import { menuDish } from "@/shared/lib/menu";
import { ProductForm } from "../product-form";

interface Props {
  product: ProductWithRelations;
  className?: string;
}

export const ChooseProductModal: React.FC<Props> = ({ product, className }) => {
  const router = useRouter();

  const [open, setOpen] = React.useState(true);
  const closing = React.useRef(false);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
    router.back();
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) close();
      }}
    >
      <DialogContent className={cn("product-dialog p-0 w-[1000px]", className)}>
        <DialogTitle className="sr-only">{menuDish(product).name}</DialogTitle>
        <ProductForm product={product} onSubmit={close} />
      </DialogContent>
    </Dialog>
  );
};
