import type { ProductPublic } from "@/types";
import { colorHasStock, getPurchasableColors, sizesInStock, sortSizes } from "@/lib/stock";

/**
 * Datos del perchero interactivo de la home.
 *
 * Cada prenda sale del catálogo real (solo productos con stock). Por cada
 * color con stock se arma una variante:
 *   - FRONT = 1ra foto del color
 *   - BACK  = foto marcada como "Foto de espalda" en el admin
 *   - HANGER = prenda sin fondo; es la que cuelga de la percha en la vista RACK
 *              y como frente en el detalle. Sin ella se usa la tarjeta con foto.
 *
 * La espalda nunca se deduce del orden de las fotos (la 2da suele ser la del
 * modelo). Sin foto de espalda, la percha no ofrece la vista BACK.
 */

export interface RackVariant {
  /** Nombre del color, o "ÚNICO" para productos de un solo color. */
  name: string;
  front: string | null;
  back: string | null;
  /** Prenda sin fondo: si está, se cuelga de la percha en vez de la foto. */
  hanger: string | null;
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

/** True si algún color con stock tiene foto de espalda. */
export function hasBackPhoto(p: ProductPublic): boolean {
  return getPurchasableColors(p).some((c) => colorHasStock(c) && !!c.back);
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
            back: c.back,
            hanger: c.hanger,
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
