"use client";
import { DropdownMenu } from "radix-ui";
import { ArrowUpDown, Check, ChevronDown } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

const options = [
  ["default", "По умолчанию"],
  ["asc", "Сначала дешевле"],
  ["desc", "Сначала дороже"],
];
export function SortPopup() {
  const router = useRouter(),
    params = useSearchParams();
  const [selected, label] =
    options.find(([value]) => value === params.get("sortBy")) ?? options[0];
  function select(value: string) {
    const next = new URLSearchParams(params);
    if (value === "default") next.delete("sortBy");
    else next.set("sortBy", value);
    router.push("/?" + next, { scroll: false });
  }
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className="tool sort"
        aria-label={"Сортировка · " + label}
      >
        <ArrowUpDown size={16} />
        {label}
        <ChevronDown size={15} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="sort-menu"
          align="end"
          sideOffset={8}
          collisionPadding={12}
        >
          <DropdownMenu.Label>Сортировка</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={selected} onValueChange={select}>
            {options.map(([value, name]) => (
              <DropdownMenu.RadioItem key={value} value={value}>
                {name}
                <DropdownMenu.ItemIndicator>
                  <Check size={17} />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
