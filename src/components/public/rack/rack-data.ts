import type { ProductPublic } from "@/types";
import { colorHasStock, getPurchasableColors, sizesInStock, sortSizes } from "@/lib/stock";

/**
 * Datos del perchero interactivo de la home.
 *
 * Cada prenda sale del catálogo real (solo productos con stock). Por cada
 * color con stock se arma una variante:
 *   - FRONT = 1ra foto del color
 *   - BACK  = 2da foto del color (si no hay, se muestra un placeholder)
 *
 * Para completar la vista BACK lo ideal es subir la foto de espalda como
 * SEGUNDA imagen del producto/color desde el admin. Si no querés tocar el
 * orden de las fotos, cargala acá en BACK_OVERRIDES con el slug del producto
 * y, opcionalmente, el nombre del color.
 */
export const BACK_OVERRIDES: Record<string, string | Record<string, string>> = {
  // "remera-world": "https://res.cloudinary.com/.../espalda.jpg",
  // "buzo-end-round": { Negro: "https://...", Gris: "https://..." },
};

export interface RackVariant {
  /** Nombre del color, o "ÚNICO" para productos de un solo color. */
  name: string;
  front: string | null;
  back: string | null;
  sizes: string[];
}

export interface RackPiece {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  variants: RackVariant[];
}

function backOverride(slug: string, color: string | null): string | null {
  const o = BACK_OVERRIDES[slug];
  if (!o) return null;
  if (typeof o === "string") return o;
  return (color && o[color]) || null;
}

export function toRackPieces(products: ProductPublic[]): RackPiece[] {
  return products
    .map((p) => {
      const variants = getPurchasableColors(p)
        .filter(colorHasStock)
        .map((c) => {
          const imgs = c.images?.length ? c.images : p.images;
          return {
            name: c.name ?? "ÚNICO",
            front: imgs[0] ?? null,
            back: backOverride(p.slug, c.name) ?? imgs[1] ?? null,
            sizes: sortSizes(sizesInStock(c.stock)),
          };
        });
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        category: p.category,
        price: p.price_sale,
        variants,
      };
    })
    .filter((piece) => piece.variants.length > 0 && piece.variants[0].front);
}
