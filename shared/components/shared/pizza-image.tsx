import Image from "next/image";
import type { PizzaSize } from "@/shared/constants/pizza";

interface Props {
  imageUrl: string;
  size: PizzaSize;
}

export function PizzaImage({ imageUrl, size }: Props) {
  return (
    <div className="pizza-stage" data-size={size}>
      <div className="pizza-preview">
        <Image loading="eager" src={imageUrl} alt="" width={508} height={508} unoptimized />
      </div>
    </div>
  );
}
