"use client";
import { useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Heart } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
} from "../ui/dialog";

type Dish = { id: number; name: string; imageUrl: string };
type Saved = { items: Dish[]; toggle: (dish: Dish) => void };
const useSaved = create<Saved>()(
  persist(
    (set) => ({
      items: [],
      toggle: (dish) =>
        set(({ items }) => ({
          items: items.some((i) => i.id === dish.id)
            ? items.filter((i) => i.id !== dish.id)
            : [dish, ...items],
        })),
    }),
    { name: "brasa-favorites" },
  ),
);

export function SaveDish({ dish }: { dish: Dish }) {
  const saved = useSaved((s) => s.items.some((i) => i.id === dish.id));
  const toggle = useSaved((s) => s.toggle);
  return (
    <button
      className="save-dish"
      aria-pressed={saved}
      aria-label={
        (saved ? "Убрать из избранного · " : "В избранное · ") + dish.name
      }
      onClick={() => toggle(dish)}
    >
      <Heart size={20} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}

export function Favorites() {
  const items = useSaved((s) => s.items);
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="saved-link"
          aria-label={"Избранное, позиций " + items.length}
        >
          <Heart size={20} />
          {items.length > 0 && <span>{items.length}</span>}
        </button>
      </DialogTrigger>
      <DialogContent className="saved-list" aria-describedby={undefined}>
        <DialogTitle>Избранное</DialogTitle>
        {!items.length && (
          <p>
            Нажми на сердечко в меню, чтобы сохранить блюдо в этом браузере.
          </p>
        )}
        {items.map((item) => (
          <div key={item.id}>
            <Link href={"/product/" + item.id} onClick={() => setOpen(false)}>
              <Image
                unoptimized
                src={item.imageUrl}
                width={66}
                height={66}
                alt=""
              />
              {item.name}
            </Link>
            <SaveDish dish={item} />
          </div>
        ))}
      </DialogContent>
    </Dialog>
  );
}
