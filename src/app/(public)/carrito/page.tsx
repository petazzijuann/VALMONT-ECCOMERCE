"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Lock, Trash2 } from "lucide-react";
import { useCartStore } from "@/store/cart";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { formatARS } from "@/lib/utils";
import EmptyCart from "@/components/checkout/EmptyCart";
import OrderSummary, { colorLabel } from "@/components/checkout/OrderSummary";
import QuantityStepper from "@/components/checkout/QuantityStepper";
import ShippingSelector from "@/components/checkout/ShippingSelector";
import { useCartSync } from "@/components/checkout/useCartSync";

const noop = () => () => {};

export default function CarritoPage() {
  const { items, removeItem, updateQuantity, clearCart } = useCartStore();
  const { notice } = useCartSync();
  // El carrito vive en el navegador: en el servidor todavía no se conoce.
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  if (!mounted) return <div className="min-h-[70vh]" />;
  if (items.length === 0) return <EmptyCart />;

  const soldOut = items.some((i) => i.max === 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14 lg:px-8">
      <div className="mb-8 flex items-end justify-between gap-4">
        <h1 className="font-bebas text-5xl leading-none md:text-6xl">Carrito</h1>
        <Link href="/tienda" className="border-b border-border pb-0.5 text-sm transition-colors hover:border-brand-green">
          Seguir comprando
        </Link>
      </div>

      {notice && (
        <p role="status" className="mb-6 border-l-2 border-brand-green bg-brand-cream/40 px-4 py-3 text-sm">{notice}</p>
      )}

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_400px]">
        <div>
          <ul className="flex flex-col">
            {items.map((item) => {
              const gone = item.max === 0;
              return (
                <li key={`${item.product_id}-${item.size}-${item.color ?? ""}`} className="flex gap-4 border-b border-border py-6 first:pt-0 sm:gap-6">
                  <Link
                    href={`/producto/${item.slug}`}
                    className={`relative aspect-[3/4] w-24 shrink-0 overflow-hidden bg-muted sm:w-28 ${gone ? "opacity-40" : ""}`}
                  >
                    {item.image && (
                      <Image src={item.image} alt={item.name} fill loader={cloudinaryLoader} sizes="112px" className="object-cover" />
                    )}
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="font-bebas text-2xl leading-none">
                          <Link href={`/producto/${item.slug}`} className="hover:underline">{item.name}</Link>
                        </h2>
                        <p className="mt-1.5 text-sm text-muted-foreground">Talle {item.size}{colorLabel(item.color)}</p>
                        {gone ? (
                          <p className="mt-1.5 text-sm font-medium text-valmont-error">Se agotó. Sacalo para seguir.</p>
                        ) : item.max !== undefined && item.max <= 2 && (
                          <p className="mt-1.5 text-xs text-brand-green">
                            {item.max === 1 ? "Es la última unidad en este talle" : "Quedan 2 unidades en este talle"}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.product_id, item.size, item.color)}
                        aria-label={`Sacar ${item.name} del carrito`}
                        className="-mr-2 -mt-2 shrink-0 p-2 text-muted-foreground transition-colors hover:text-valmont-error"
                      >
                        <Trash2 size={18} strokeWidth={1.5} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      {gone ? <span /> : (
                        <QuantityStepper
                          value={item.quantity}
                          max={item.max}
                          label={`Cantidad de ${item.name}`}
                          onChange={(q) => updateQuantity(item.product_id, item.size, item.color, q)}
                        />
                      )}
                      <p className="price-text text-lg">{formatARS(item.price * item.quantity)}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={clearCart}
            className="mt-6 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-valmont-error hover:underline"
          >
            Vaciar carrito
          </button>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="border border-border bg-white p-6">
            <h2 className="mb-4 font-bebas text-2xl">¿Cómo lo recibís?</h2>
            <ShippingSelector />
            <div className="mt-6">
              <OrderSummary coupon={null} />
            </div>
            {soldOut ? (
              <p className="mt-6 text-center text-sm text-valmont-error">Sacá las prendas agotadas para continuar.</p>
            ) : (
              <Link
                href="/checkout"
                className="mt-6 block w-full bg-brand-green py-4 text-center text-sm font-bold tracking-widest text-brand-cream transition-colors hover:bg-green-mid"
              >
                FINALIZAR COMPRA
              </Link>
            )}
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Lock size={12} /> Pagás por transferencia al confirmar. ¿Tenés un cupón? Lo cargás en el próximo paso.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
