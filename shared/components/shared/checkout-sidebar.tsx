import Link from "next/link";
import React from "react";
import { WhiteBlock } from "./white-block";
import { ArrowRight } from "lucide-react";
import { Button, Skeleton } from "../ui";
import { cn } from "@/shared/lib/utils";

interface Props {
  totalAmount: number;
  loading?: boolean;
  className?: string;
}

export const CheckoutSidebar: React.FC<Props> = ({
  className,
  loading,
  totalAmount,
}) => {
  return (
    <WhiteBlock className={cn("p-6 sticky top-4", className)}>
      <div className="flex flex-col gap-1">
        <span className="text-xl">К оплате</span>
        {loading ? (
          <Skeleton className="h-11 w-48" />
        ) : (
          <span className="h-11 text-[34px] font-extrabold">
            {totalAmount} ₽
          </span>
        )}
      </div>

      {!totalAmount && !loading && (
        <Link className="text-primary underline" href="/">
          Выбрать блюда
        </Link>
      )}
      <Button
        disabled={!totalAmount || loading}
        loading={loading}
        type="submit"
        className="w-full h-14 rounded-2xl mt-6 text-base font-bold"
      >
        Перейти к оплате
        <ArrowRight className="w-5 ml-2" />
      </Button>
    </WhiteBlock>
  );
};
