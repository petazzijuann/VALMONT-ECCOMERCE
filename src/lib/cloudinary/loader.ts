"use client";

import type { ImageLoaderProps } from "next/image";

/**
 * Loader para next/image que usa las transformaciones de Cloudinary
 * (formato automático AVIF/WebP, calidad automática y ancho justo) en vez
 * de pasar por el optimizador de Vercel. Las fotos llegan más livianas y
 * desde el CDN de Cloudinary, ya cacheadas.
 *
 * Si la URL no es de Cloudinary, la devuelve tal cual.
 */
export function cloudinaryLoader({ src, width, quality }: ImageLoaderProps): string {
  const marker = "/image/upload/";
  if (!src.includes("res.cloudinary.com") || !src.includes(marker)) return src;
  const q = quality ? `q_${quality}` : "q_auto";
  const transform = `f_auto,${q},c_limit,w_${width}`;
  return src.replace(marker, `${marker}${transform}/`);
}
