"use client";

import Image from "next/image";
import { useCartStore } from "@/store/cart";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { quoteShipping } from "@/lib/shipping";
import { formatARS } from "@/lib/utils";
import type { CouponValidated } from "@/types";

export function colorLabel(color: string | null | undefined): string {
  return color && color !== "Único" ? ` · ${color}` : "";
}

/** Totales, con el cupón ya aplicado. Es el mismo cálculo que hace el servidor. */
export function useTotals(coupon: CouponValidated | null) {
  const subtotal = useCartStore((s) => s.totalPrice());
  const shippingType = useCartStore((s) => s.shippingType);
  const shippingCp = useCartStore((s) => s.shippingCp);
  const shipping = quoteShipping(shippingType, shippingCp);

  let discount = 0;
  if (coupon?.type === "percent") discount = Math.floor((subtotal * Number(coupon.value)) / 100);
  if (coupon?.type === "fixed") discount = Math.min(Number(coupon.value), subtotal);
  const shippingCost = coupon?.type === "free_shipping" ? 0 : (shipping?.cost ?? 0);
  return { subtotal, shipping, shippingCost, discount, total: subtotal - discount + shippingCost };
}

export default function OrderSummary({ coupon }: { coupon: CouponValidated | null }) {
  const items = useCartStore((s) => s.items);
  const { subtotal, shipping, shippingCost, discount, total } = useTotals(coupon);

  return (
    <>
      <ul className="mb-5 flex flex-col gap-4">
        {items.map((item) => (
          <li key={`${item.product_id}-${item.size}-${item.color ?? ""}`} className="flex items-center gap-3">
            <div className="relative h-16 w-12 shrink-0 overflow-hidden bg-muted">
              {item.image && (
                <Image src={item.image} alt="" fill loader={cloudinaryLoader} sizes="48px" className="object-cover" />
              )}
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate font-medium">{item.name}</p>
              <p className="text-xs text-muted-foreground">
                Talle {item.size}{colorLabel(item.color)} · ×{item.quantity}
              </p>
            </div>
            <span className="text-sm">{formatARS(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>

      <dl className="flex flex-col gap-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd>{formatARS(subtotal)}</dd>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-brand-green">
            <dt>Cupón {coupon?.code}</dt>
            <dd>−{formatARS(discount)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{shipping?.label ?? "Envío"}</dt>
          <dd className="shrink-0">
            {!shipping ? <span className="text-muted-foreground">A elegir</span> : shippingCost === 0 ? "Gratis" : formatARS(shippingCost)}
          </dd>
        </div>
        <div className="mt-2 flex items-baseline justify-between border-t border-border pt-4">
          <dt className="label-tag">Total</dt>
          <dd className="price-text text-2xl">{formatARS(total)}</dd>
        </div>
      </dl>
    </>
  );
}
