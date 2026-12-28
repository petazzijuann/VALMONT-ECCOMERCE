import { unstable_cache, revalidateTag, revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma/client";
import { productHasSizeInStock, productHasStock } from "@/lib/stock";
import { hasBackPhoto } from "@/components/public/rack/rack-data";
import type { ProductPublic } from "@/types";

/**
 * Catálogo público cacheado.
 *
 * Antes cada visita a /tienda consultaba la base y renderizaba TODOS los
 * productos. Ahora el catálogo (solo productos publicados y con stock) se
 * guarda en caché y se pagina en memoria: es chico (decenas de productos)
 * y así filtrar por talle/color contempla la regla de stock del checkout.
 *
 * La caché se invalida con `invalidateCatalog()` cada vez que cambia un
 * producto o su stock (admin, bot de Telegram, ventas). Como red de
 * seguridad se revalida sola cada 5 minutos.
 */

export const CATALOG_TAG = "catalog";
export const PAGE_SIZE = 12;

const getCatalog = unstable_cache(
  async (): Promise<ProductPublic[]> => {
    const products = await prisma.product.findMany({
      where: { is_published: true },
      select: {
        id: true, name: true, slug: true, description: true,
        category: true, images: true, tags: true,
        price_sale: true, stock: true, color_variants: true, is_published: true,
        created_at: true, updated_at: true,
      },
      orderBy: { created_at: "desc" },
    });

    return products.filter(productHasStock).map((p) => ({
      ...p,
      price_sale: Number(p.price_sale),
      created_at: p.created_at.toISOString(),
      updated_at: p.updated_at.toISOString(),
    })) as unknown as ProductPublic[];
  },
  ["public-catalog-v1"],
  { tags: [CATALOG_TAG], revalidate: 300 }
);

export interface CatalogFilters {
  category?: string;
  size?: string;
  q?: string;
}

export interface CatalogPage {
  items: ProductPublic[];
  total: number;
  nextOffset: number | null;
}

function normalize(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export async function queryCatalog(
  filters: CatalogFilters,
  offset = 0,
  limit = PAGE_SIZE
): Promise<CatalogPage> {
  const all = await getCatalog();
  const { category, size } = filters;
  const q = filters.q?.trim();
  const needle = q && q.length >= 2 ? normalize(q) : null;

  const filtered = all.filter((p) => {
    if (category && category !== "todos" && p.category !== category) return false;
    if (size && !productHasSizeInStock(p, size)) return false;
    if (needle && !normalize(`${p.name} ${p.description}`).includes(needle)) return false;
    return true;
  });

  const safeOffset = Math.max(0, offset);
  const safeLimit = Math.min(Math.max(1, limit), 48);
  const items = filtered.slice(safeOffset, safeOffset + safeLimit);
  const next = safeOffset + items.length;

  return {
    items,
    total: filtered.length,
    nextOffset: next < filtered.length ? next : null,
  };
}

export async function getLatestProducts(limit = 8): Promise<ProductPublic[]> {
  const all = await getCatalog();
  return all.slice(0, limit);
}

/**
 * Prendas para el perchero de la home: evita repetir las de "Nuevos ingresos"
 * (las primeras `skip`) y prioriza las que tienen foto de espalda.
 */
export async function getRackProducts(limit = 14, skip = 8): Promise<ProductPublic[]> {
  const all = await getCatalog();
  const pool = all.length - skip >= 6 ? all.slice(skip) : all;
  const withBack = pool.filter(hasBackPhoto);
  const rest = pool.filter((p) => !hasBackPhoto(p));
  return [...withBack, ...rest].slice(0, limit);
}

/**
 * Invalida el catálogo y las páginas de producto. Llamar después de crear,
 * editar o borrar productos, o de cambiar stock. Nunca tira error: fuera de
 * un request de Next (scripts) simplemente no hace nada.
 */
export function invalidateCatalog() {
  try {
    revalidateTag(CATALOG_TAG, { expire: 0 });
    revalidatePath("/", "page");
    revalidatePath("/producto/[slug]", "page");
  } catch (err) {
    console.warn("invalidateCatalog: no se pudo revalidar", err);
  }
}

export interface CategoryHighlight {
  category: string;
  count: number;
  image: string | null;
}

/** Para la home: cantidad de productos con stock y una foto por categoría. */
export async function getCategoryHighlights(categories: string[]): Promise<CategoryHighlight[]> {
  const all = await getCatalog();
  return categories.map((category) => {
    const items = all.filter((p) => p.category === category);
    const withImage = items.find((p) => p.images?.length);
    return { category, count: items.length, image: withImage?.images[0] ?? null };
  });
}
