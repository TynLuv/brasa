import { prisma } from "@/prisma/prisma-client";
import { getUserSession } from "@/shared/lib/get-user-session";
import { menuDish } from "@/shared/lib/menu";
import { redirect } from "next/navigation";

export default async function DashboardProducts() {
  if ((await getUserSession())?.role !== "ADMIN") redirect("/not-auth");
  const groups = await prisma.category.findMany({
    include: { products: { include: { items: { orderBy: { price: "asc" } } } } },
    orderBy: { id: "asc" },
  });
  return (
    <section>
      <h1 className="text-3xl font-bold">Каталог Brasa</h1>
      {groups.map(group => (
        <section key={group.id} className="my-8">
          <h2 className="mb-3 text-xl font-bold">{group.name}</h2>
          {group.products.map(product => (
            <div className="flex justify-between border-b py-2" key={product.id}>
              <span>{menuDish(product).name}</span>
              <span>{product.items.length > 1 && "от "}{product.items[0] ? product.items[0].price + " ₽" : "Нет цены"}</span>
            </div>
          ))}
        </section>
      ))}
    </section>
  );
}
