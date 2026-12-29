import { lookupZone } from "@/data/shipping-zones";
import type { ShippingOption } from "@/types";

/**
 * Tarifas de envío: se cobra UN envío por pedido, sin importar cuántas
 * prendas lleve. Las usan el carrito, el checkout y la API de pedidos:
 * el costo que se cobra SIEMPRE se recalcula en el servidor con esto, nunca
 * se toma el que manda el navegador.
 */

export const FIXED_OPTIONS: ShippingOption[] = [
  {
    type:       "rosario",
    label:      "Envío en Rosario",
    days_label: "Coordinamos fecha de entrega",
    cost:       3000,
  },
  {
    type:       "retiro_local",
    label:      "Retiro en local",
    days_label: "España 1541, Rosario · Coordinamos horario por WhatsApp",
    cost:       0,
  },
];

export type NationalKind = "sucursal" | "domicilio";

export function isNational(type: string | null | undefined): boolean {
  return type === "nacional_sucursal" || type === "nacional_domicilio";
}

export function isPickup(type: string | null | undefined): boolean {
  return type === "retiro_local";
}

export function nationalOption(kind: NationalKind, cp: string): ShippingOption | null {
  const zone = /^\d{4}$/.test(cp) ? lookupZone(cp) : null;
  if (!zone) return null;
  return {
    type:       `nacional_${kind}`,
    label:      `Envío Nacional – ${kind === "sucursal" ? "Retiro en sucursal" : "A domicilio"}`,
    days_label: "5-8 días hábiles",
    cost:       zone[kind],
    cp,
  };
}

/**
 * Devuelve la opción con el costo correcto para ese código postal, o null si
 * la opción no existe o el código postal no tiene zona.
 */
export function quoteShipping(
  type: string | null | undefined,
  cp: string | null | undefined
): ShippingOption | null {
  if (!type) return null;
  const fixed = FIXED_OPTIONS.find((o) => o.type === type);
  if (fixed) return fixed;
  if (type === "nacional_sucursal") return nationalOption("sucursal", cp ?? "");
  if (type === "nacional_domicilio") return nationalOption("domicilio", cp ?? "");
  return null;
}
