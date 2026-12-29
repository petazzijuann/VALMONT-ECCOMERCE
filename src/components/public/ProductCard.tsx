"use client";

import Image from "next/image";
import Link from "next/link";
import { formatARS } from "@/lib/utils";
import type { ProductPublic } from "@/types";

import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { colorHasStock, getPurchasableColors, productSizesInStock, productUnits } from "@/lib/stock";

// Se calcula una vez al cargar el módulo (no en cada render).
const NEW_SINCE = Date.now() - 21 * 24 * 60 * 60 * 1000;

export default function ProductCard({
  product,
  priority = false,
}: {
  product: ProductPublic;
  priority?: boolean;
}) {
  // Imágenes del primer color con stock comprable; talles = solo los que
  // tienen stock en algún color (misma regla que el checkout).
  const colors = getPurchasableColors(product);
  const colorWithStock = colors.find(colorHasStock) ?? colors[0];

  const images = colorWithStock?.images?.length ? colorWithStock.images : product.images;
  const img1 = images[0];
  const img2 = images[1];
  const sizes = productSizesInStock(product);
  // "NUEVO" para productos cargados en los últimos 21 días.
  const colorCount = colors.filter(colorHasStock).length;
  const lastUnit = productUnits(product) === 1;
  const isNew = new Date(product.created_at).getTime() > NEW_SINCE;

  return (
    <Link href={`/producto/${product.slug}`} className="group block" data-cursor="VER">
      {/* Imagen */}
      <div className="relative mb-4 aspect-[3/4] overflow-hidden bg-muted">
        {img1 ? (
          <>
            <Image
              src={img1}
              alt={product.name}
              fill
              loader={cloudinaryLoader}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : undefined}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.06]"
            />
            {/* Segunda foto: entra con un barrido de abajo hacia arriba */}
            {img2 && (
              <div className="absolute inset-0 [clip-path:inset(100%_0_0_0)] transition-[clip-path] duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:[clip-path:inset(0_0_0_0)]">
                <Image
                  src={img2}
                  alt=""
                  fill
                  loader={cloudinaryLoader}
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="scale-110 object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-100"
                />
              </div>
            )}
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-muted">
            <span className="label-tag text-muted-foreground">SIN IMAGEN</span>
          </div>
        )}

        {/* Etiquetas */}
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1">
          {isNew && (
            <span className="label-tag bg-brand-cream px-2 py-1 text-[10px] text-brand-green">NUEVO</span>
          )}
        </div>

        {/* Talles disponibles: suben al pasar el mouse */}
        {sizes.length > 0 && (
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-1 p-3 transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] md:translate-y-full md:group-hover:translate-y-0">
            {sizes.map((s) => (
              <span
                key={s}
                className="label-tag min-w-8 bg-brand-cream/95 px-2 py-1 text-center text-[10px] text-brand-green backdrop-blur"
              >
                {s === "UNICO" ? "Único" : s}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col gap-x-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="relative inline-block font-bebas text-xl leading-tight md:text-2xl">
            {product.name}
            <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-500 group-hover:scale-x-100" />
          </h3>
          {(lastUnit || colorCount > 1) && (
            <p className={`mt-1 text-xs ${lastUnit ? "text-brand-green" : "text-muted-foreground"}`}>
              {lastUnit ? "Última unidad" : `${colorCount} colores`}
            </p>
          )}
        </div>
        <p className="price-text shrink-0 text-sm leading-6 md:text-lg md:leading-7">{formatARS(product.price_sale)}</p>
      </div>
    </Link>
  );
}
