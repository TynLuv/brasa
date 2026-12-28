"use client";
import { Container } from "./container";
import { Catigories } from "./catigories";
import { SortPopup } from "./sort-popup";
import { Category } from "@prisma/client";
import { Filters, filterKeys } from "./filters";
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Dialog, DialogContent, DialogTrigger } from "../ui/dialog";

export function TopBar({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const params = useSearchParams();
  const count = filterKeys.filter((key) => params.has(key)).length;
  return (
    <div id="menu">
      <Container className="tools">
        <Catigories items={categories} />
        <div className="flex items-center gap-2 shrink-0">
          <SortPopup />
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="tool">
                <SlidersHorizontal size={16} />
                Фильтры{count > 0 && <b className="filter-count">{count}</b>}
              </button>
            </DialogTrigger>
            <DialogContent onOpenAutoFocus={event=>{event.preventDefault();(event.currentTarget as HTMLElement).focus()}}
              className="filter-panel"
              aria-describedby={undefined}
            >
              <Filters onDone={() => setOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>
      </Container>
    </div>
  );
}
