/** Dirección pública de la tienda, sin barra al final. */
export const SITE_URL = (process.env.NEXT_PUBLIC_BASE_URL ?? "https://www.valmont-jarg.com").replace(/\/$/, "");

/** Datos de contacto públicos. Se usan en el servidor y en el navegador. */
export const INSTAGRAM = process.env.NEXT_PUBLIC_CONTACT_INSTAGRAM ?? "valmont.jarg";
export const INSTAGRAM_URL = `https://instagram.com/${INSTAGRAM}`;

export const CATEGORIES = [
  { value: "remeras",    label: "Remeras" },
  { value: "pantalones", label: "Pantalones" },
  { value: "buzos",      label: "Buzos" },
  { value: "accesorios", label: "Accesorios" },
] as const;

export function categoryLabel(value: string | undefined): string | null {
  return CATEGORIES.find((c) => c.value === value)?.label ?? null;
}

export interface ShopFilters {
  categoria?: string;
  talle?: string;
  q?: string;
  orden?: string;
}

/** Link a la tienda con esos filtros (los vacíos no se agregan). */
export function shopHref(filters: ShopFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  const qs = params.toString();
  return qs ? `/tienda?${qs}` : "/tienda";
}
