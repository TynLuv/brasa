import { menuDish } from "@/shared/lib/menu";
import { prisma } from "@/prisma/prisma-client";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("query") || "";

  const products = await prisma.product.findMany({ orderBy: { id: "asc" } });
  const results = products.filter((p) =>
    [p.name, menuDish(p).name].some((name) =>
      name.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );
  return NextResponse.json(results.slice(0, 5));
}
