import Header from "@/shared/components/shared/header";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Brasa | Корзина",
  description: "Оформление заказа",
};

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen">
      <Suspense>
        <Header
          hasSearch={false}
          hasCart={false}
          className="border-b-gray-200"
        />
      </Suspense>
      {children}
    </main>
  );
}
