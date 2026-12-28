import Link from "next/link";
import { getComboPrices } from "@/shared/lib/combo-prices";
import { getCampaigns } from "@/shared/lib/campaigns";
import { RestaurantReels } from "@/shared/components/shared/restaurant-reels";
import { Container, TopBar } from "@/shared/components/shared";
import { ProductsGroupList } from "@/shared/components/shared/products-group-list";
import { findPizzas, GetSearchParams } from "@/shared/lib/find-pizzas";
import { ArrowUp } from "lucide-react";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<GetSearchParams>;
}) {
  const params = await searchParams;
  const [menu, reels, comboPrices] = await Promise.all([
    findPizzas(params),
    getCampaigns(),
    getComboPrices(),
  ]);
  const categories = menu.filter((c) => c.products.length);
  return (
    <>
      <Container>
        <h1 className="sr-only">Brasa — меню городского ресторана</h1>
        {reels.length > 0 && <RestaurantReels reels={reels} />}
      </Container>
      <TopBar categories={categories.map(({ id, name }) => ({ id, name }))} />
      <Container className="pb-14">
        {categories.map((category) => (
          <ProductsGroupList
            key={category.id}
            title={category.name}
            categoryId={category.id}
            items={category.products}
            comboPrices={category.name === "Комбо" ? comboPrices : undefined}
          />
        ))}
        {!categories.length && (
          <div className="py-16 text-center">
            <h2>Блюд с такими параметрами нет</h2>
            <Link href="/" className="text-primary underline">
              Сбросить фильтры
            </Link>
          </div>
        )}
      </Container>
      <footer>
        <Container className="flex items-center justify-between py-8">
          <strong>Brasa</strong>
          <a className="flex items-center gap-2" href="#menu">
            К меню <ArrowUp size={16} />
          </a>
        </Container>
      </footer>
    </>
  );
}
