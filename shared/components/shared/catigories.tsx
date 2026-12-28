"use client";

import { cn } from "@/shared/lib/utils";
import { useCategoryStore } from "@/shared/store/category";
import { Category } from "@prisma/client";
import React from "react";

interface Props {
  items: Category[];
  className?: string;
}

export const Catigories: React.FC<Props> = ({ items, className }) => {
  const categoryActiveId = useCategoryStore((state) => state.activeId);
  const current = items.some((item) => item.id === categoryActiveId)
    ? categoryActiveId
    : items[0]?.id;
  const nav = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    const groups = items.map(({ name, id }) => ({
      id,
      element: document.getElementById(name),
    }));
    const bar = document.getElementById("menu");
    let frame = 0;
    const update = () => {
      frame = 0;
      const threshold = (bar?.offsetHeight ?? 80) + 32;
      let active: number | undefined = groups[0]?.id;
      for (const group of groups) {
        if (
          group.element &&
          group.element.getBoundingClientRect().top <= threshold
        )
          active = group.id;
      }
      if (
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 1
      )
        active = groups.at(-1)?.id;
      const store = useCategoryStore.getState();
      if (active !== undefined && active !== store.activeId)
        store.setActiveId(active);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [items]);

  React.useEffect(() => {
    const container = nav.current;
    const link = container?.querySelector("[aria-current]");
    if (!container || !link) return;
    const bounds = container.getBoundingClientRect();
    const { left, right } = link.getBoundingClientRect();
    if (left < bounds.left || right > bounds.right)
      container.scrollBy({
        left: (left + right - bounds.left - bounds.right) / 2,
      });
  }, [current]);

  return (
    <nav
      ref={nav}
      aria-label="Разделы меню"
      className={cn("sections", className)}
    >
      {items.map(({ name, id }) => (
        <a
          key={id}
          href={"#" + name}
          aria-current={current === id ? "location" : undefined}
        >
          {name}
        </a>
      ))}
    </nav>
  );
};
export default Catigories;
