import { SaveDish } from "./favorites";
import Link from "next/link";
import Image from "next/image";
import { menuDish } from "@/shared/lib/menu";

interface Props {
  id: number;
  name: string;
  price: number;
  comboPrices?: Record<string, number>;
  imageUrl: string;
  multiple: boolean;
  eager?: boolean;
  variantId?: number;
}

export function ProductCard(product: Props) {
  const { name, imageUrl, key } = menuDish(product);
  const total = key && product.comboPrices?.[key];
  const separate = total && total > product.price ? total : undefined;
  const tag = separate
    ? "−" + Math.floor(((separate - product.price) / separate) * 100) + "%"
    : key &&
        [
          "meat",
          "teriyaki",
          "swiss",
          "grilled",
          "loaded",
          "cake",
          "berry",
        ].includes(key)
      ? "Новинка"
      : key && ["hot", "jalapeno", "spicy"].includes(key)
        ? "Острое"
        : null;
  return (
    <article className="dish-wrap">
      <Link
        className="dish"
        href={
          "/product/" +
          product.id +
          (product.variantId ? "?variant=" + product.variantId : "")
        }
      >
        <div className="dish-art">
          {tag && <span className="ribbon">{tag}</span>}
          <Image
            loading={product.eager ? "eager" : "lazy"}
            unoptimized
            width={240}
            height={240}
            src={imageUrl}
            alt=""
          />
        </div>
        <div className="dish-label">
          <h3>{name}</h3>
          {separate && (
            <del aria-label={"По отдельности " + separate + " рублей"}>
              {separate} ₽
            </del>
          )}
          <span className="dish-price">
            {product.multiple ? "от " : ""}
            {product.price} ₽
          </span>
        </div>
      </Link>
      <SaveDish dish={{ id: product.id, name, imageUrl }} />
    </article>
  );
}
