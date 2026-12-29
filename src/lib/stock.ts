import type { ColorVariant, StockMap } from "@/types";

/**
 * Stock "comprable" de un producto, con la MISMA regla que usa el checkout
 * (api/orders y reserveStock):
 *  - Producto multicolor (color_variants con nombre distinto de "Único"):
 *    el stock real es el de cada color; `stock` general se ignora porque
 *    puede quedar desincronizado.
 *  - Producto de color único: el stock real es `stock`.
 *
 * Usar esto en todo lo público (tienda, home, API) evita mostrar productos
 * o talles que después el checkout rechaza por falta de stock.
 */

export interface PurchasableColor {
  name: string | null;
  images: string[];
  stock: StockMap;
  /** Foto específica de la espalda, si se cargó. */
  back: string | null;
  /** Prenda colgada sin fondo, para el perchero. */
  hanger: string | null;
}

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "UNICO", "36", "38", "40", "42", "44", "46"];

function qty(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function isMultiColor(variants: ColorVariant[] | null | undefined): boolean {
  return !!variants && variants.length > 0 && variants[0].name !== "Único";
}

export function getPurchasableColors(product: {
  stock: unknown;
  color_variants?: unknown;
  images?: string[];
}): PurchasableColor[] {
  const variants = (product.color_variants ?? []) as ColorVariant[];
  if (isMultiColor(variants)) {
    return variants.map((v) => ({
      name: v.name,
      images: v.images?.length ? v.images : (product.images ?? []),
      stock: (v.stock ?? {}) as StockMap,
      back: v.back || null,
      hanger: v.hanger || null,
    }));
  }
  return [
    {
      name: null,
      images: product.images ?? [],
      stock: (product.stock ?? {}) as StockMap,
      back: variants[0]?.back || null,
      hanger: variants[0]?.hanger || null,
    },
  ];
}

export function sizesInStock(stock: StockMap | null | undefined): string[] {
  return Object.entries(stock ?? {})
    .filter(([, q]) => qty(q) > 0)
    .map(([size]) => size);
}

export function colorHasStock(color: PurchasableColor): boolean {
  return sizesInStock(color.stock).length > 0;
}

/** True si el producto tiene al menos un talle con stock en algún color. */
export function productHasStock(product: Parameters<typeof getPurchasableColors>[0]): boolean {
  return getPurchasableColors(product).some(colorHasStock);
}

/** True si el talle tiene stock en algún color del producto. */
export function productHasSizeInStock(
  product: Parameters<typeof getPurchasableColors>[0],
  size: string
): boolean {
  return getPurchasableColors(product).some((c) => qty(c.stock[size]) > 0);
}

/** Unidades en total, sumando todos los colores y talles. */
export function productUnits(product: Parameters<typeof getPurchasableColors>[0]): number {
  return getPurchasableColors(product).reduce(
    (sum, c) => sum + Object.values(c.stock).reduce((n: number, q) => n + Math.max(0, qty(q)), 0),
    0
  );
}

/** Talles con stock en cualquier color, ordenados. */
export function productSizesInStock(product: Parameters<typeof getPurchasableColors>[0]): string[] {
  const set = new Set<string>();
  for (const c of getPurchasableColors(product)) sizesInStock(c.stock).forEach((s) => set.add(s));
  return sortSizes([...set]);
}

export function sortSizes(sizes: string[]): string[] {
  return [...sizes].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a.toUpperCase());
    const ib = SIZE_ORDER.indexOf(b.toUpperCase());
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });
}
