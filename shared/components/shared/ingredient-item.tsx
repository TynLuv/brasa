import { CircleCheck, Plus } from "lucide-react";

interface Props {
  name: string;
  price: number;
  active?: boolean;
  onClick?: () => void;
}
export function IngredientItem({ name, price, active, onClick }: Props) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="rounded-xl border bg-white p-2 text-sm leading-tight aria-pressed:border-primary aria-pressed:bg-secondary"
    >
      {name}
      <span className="mt-1 flex justify-center items-center gap-1 font-bold text-primary">
        {active ? <CircleCheck size={15} /> : <Plus size={15} />}
        {price} ₽
      </span>
    </button>
  );
}
