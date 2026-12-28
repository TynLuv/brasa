"use client";

import { cn } from "@/shared/lib/utils";
import { Api } from "@/shared/services/api-client";
import { Product } from "@prisma/client";
import { Search } from "lucide-react";
import Link from "next/link";
import { menuDish } from "@/shared/lib/menu";
import React from "react";
import { useClickAway } from "react-use";

interface Props {
  className?: string;
}

export const SearchInput: React.FC<Props> = ({ className }) => {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [focused, setFocused] = React.useState(false);
  const [products, setProducts] = React.useState<Product[]>([]);
  const ref = React.useRef(null);

  useClickAway(ref, () => {
    setFocused(false);
  });

  const [message,setMessage] = React.useState("");
  React.useEffect(() => {
    if (!focused) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const response = await Api.products.search(searchQuery);
        if (!cancelled) {
          setProducts(response);
          setMessage(response.length ? "" : "Блюд не найдено");
        }
      } catch {
        if (!cancelled) setMessage("Не удалось загрузить меню");
      }
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [searchQuery,focused]);

  const onClickItem = () => {
    setFocused(false);
    setSearchQuery("");
    setProducts([]);
  };

  const handleChangeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessage("");
    setProducts([]);
    setSearchQuery(e.target.value);
  };

  return (
    <>
      {focused && (
        <div className="fixed top-0 left-0 bottom-0 right-0 bg-black/50 z-30" />
      )}

      <div
        ref={ref}
        className={cn(
          "flex rounded-2xl flex-1 justify-between relative h-11 z-30 w-full",
          className,
        )}
      >
        <Search className="absolute top-1/2 translate-y-[-50%] left-3 h-5 text-gray-400" />
        <input
          className="rounded-full outline-primary bg-neutral-100 pl-11 w-full"
          type="text"
          placeholder="Поиск по меню"
          aria-label="Поиск по меню"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setFocused(false);
              e.currentTarget.blur();
            }
          }}
          onFocus={() => setFocused(true)}
          value={searchQuery}
          onChange={handleChangeInput}
        />

        {focused && message && <p role="status" className="absolute top-12 w-full rounded-xl bg-white p-3">{message}</p>}
        {products.length > 0 && (
          <div
            className={cn(
              "absolute max-h-[55vh] overflow-auto w-full bg-white rounded-xl py-2 top-14 shadow-md transition-all duration-200 invisible opacity-0 z-30",
              focused && products.length > 0 && "visible opacity-100 top-12",
            )}
          >
            {products
              .map((product) => ({ ...product, ...menuDish(product) }))
              .map((product) => (
                <Link
                  key={product.id}
                  onClick={onClickItem}
                  className="flex items-center gap-3 w-full px-3 py-2 hover:bg-primary/10 cursor-pointer"
                  href={`/product/${product.id}`}
                >
                  <img
                    className="rounded-sm h-8 w-8 object-cover"
                    src={product.imageUrl}
                    alt={product.name}
                  />
                  <span>{product.name}</span>
                </Link>
              ))}
          </div>
        )}
      </div>
    </>
  );
};
