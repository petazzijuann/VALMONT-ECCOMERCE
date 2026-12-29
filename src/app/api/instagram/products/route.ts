import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { safeCompareSecret } from "@/lib/security";
import { productHasStock } from "@/lib/stock";

export async function GET(request: NextRequest) {
  const secret = request.headers.get("x-api-secret");
  if (!safeCompareSecret(secret, process.env.INSTAGRAM_API_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const products = await prisma.product.findMany({
    where: { is_published: true },
    select: {
      id:             true,
      name:           true,
      category:       true,
      price_sale:     true,
      images:         true,
      stock:          true,
      color_variants: true,
    },
  });

  const inStock = products
    .filter((p) => productHasStock(p))
    .filter((p) => p.images.length > 0)
    .map((p) => ({
      id:         p.id,
      name:       p.name,
      category:   p.category,
      price_sale: Number(p.price_sale),
      image_url:  p.images[0],
      has_stock:  true,
    }));

  return NextResponse.json(inStock);
}
