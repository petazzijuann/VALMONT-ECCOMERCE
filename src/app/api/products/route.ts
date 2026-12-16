import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import type { Prisma } from "../../../generated/prisma/client";
import { productHasSizeInStock, productHasStock } from "@/lib/stock";

const SELECT = {
  id: true,
  name: true,
  slug: true,
  description: true,
  category: true,
  images: true,
  tags: true,
  price_sale: true,
  stock: true,
  color_variants: true,
  is_published: true,
  created_at: true,
  updated_at: true,
  // price_cost: NUNCA incluir aquí
} satisfies Prisma.ProductSelect;

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const category = searchParams.get("category");
  const size = searchParams.get("size");
  const limit = parseInt(searchParams.get("limit") ?? "100");

  const where: Prisma.ProductWhereInput = { is_published: true };
  if (category) where.category = category;
  const products = await prisma.product.findMany({
    where,
    select: SELECT,
    orderBy: { created_at: "desc" },
  });

  // Solo productos con stock comprable (misma regla que el checkout).
  // El filtro por talle contempla el stock de todos los colores.
  const serialized = products
    .filter((p) => (size ? productHasSizeInStock(p, size) : productHasStock(p)))
    .slice(0, Number.isFinite(limit) && limit > 0 ? limit : 100)
    .map((p) => ({
      ...p,
      price_sale: Number(p.price_sale),
      created_at: p.created_at.toISOString(),
      updated_at: p.updated_at.toISOString(),
    }));

  return NextResponse.json(serialized);
}
