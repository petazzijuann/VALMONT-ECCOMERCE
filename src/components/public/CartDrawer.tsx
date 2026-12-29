"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Trash2, X } from "lucide-react";
import { useCartStore } from "@/store/cart";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { formatARS } from "@/lib/utils";
import QuantityStepper from "@/components/checkout/QuantityStepper";
import { colorLabel } from "@/components/checkout/OrderSummary";

export default function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQuantity } = useCartStore();
  const closeRef = useRef<HTMLButtonElement>(null);
  // Se calculan de `items` y no con los métodos del store: esos leen el carrito
  // guardado antes de tiempo y la primera pintada no coincide con la del servidor.
  const units = items.reduce((n, i) => n + i.quantity, 0);
  const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeCart(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      previous?.focus?.({ preventScroll: true });
    };
  }, [isOpen, closeCart]);

  return (
    <>
      <div
        aria-hidden
        onClick={closeCart}
        className={`fixed inset-0 z-50 bg-black/50 transition-opacity duration-300 ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Carrito"
        inert={!isOpen}
        className={`fixed right-0 top-0 z-50 flex h-dvh w-full flex-col bg-white transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] sm:max-w-md ${
          isOpen ? "translate-x-0 shadow-2xl" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <p className="font-bebas text-2xl">
            Tu carrito
            {units > 0 && (
              <span className="ml-2 font-inter text-sm text-muted-foreground">
                {units} {units === 1 ? "prenda" : "prendas"}
              </span>
            )}
          </p>
          <button ref={closeRef} type="button" onClick={closeCart} aria-label="Cerrar carrito" className="-mr-2 p-2 transition-opacity hover:opacity-60">
            <X size={22} />
          </button>
        </div>

        <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
              <ShoppingBag size={40} strokeWidth={1} className="text-brand-green" />
              <p className="text-muted-foreground">Todavía no agregaste nada.</p>
              <Link href="/tienda" onClick={closeCart} className="bg-brand-green px-8 py-3 text-sm font-bold tracking-widest text-brand-cream transition-colors hover:bg-green-mid">
                IR A LA TIENDA
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-6">
              {items.map((item) => (
                <li key={`${item.product_id}-${item.size}-${item.color ?? ""}`} className="flex gap-4">
                  <Link href={`/producto/${item.slug}`} onClick={closeCart} className="relative h-28 w-[84px] shrink-0 overflow-hidden bg-muted">
                    {item.image && <Image src={item.image} alt={item.name} fill loader={cloudinaryLoader} sizes="84px" className="object-cover" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-tight">{item.name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">Talle {item.size}{colorLabel(item.color)}</p>
                        {item.max === 1 && <p className="mt-1 text-xs text-brand-green">Última unidad</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.product_id, item.size, item.color)}
                        aria-label={`Sacar ${item.name} del carrito`}
                        className="-mr-2 -mt-2 p-2 text-muted-foreground transition-colors hover:text-valmont-error"
                      >
                        <Trash2 size={16} strokeWidth={1.5} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <QuantityStepper
                        size="sm"
                        value={item.quantity}
                        max={item.max}
                        label={`Cantidad de ${item.name}`}
                        onChange={(q) => updateQuantity(item.product_id, item.size, item.color, q)}
                      />
                      <p className="price-text text-base">{formatARS(item.price * item.quantity)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-border px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5">
            <div className="flex items-baseline justify-between">
              <p className="label-tag">Subtotal</p>
              <p className="price-text text-xl">{formatARS(subtotal)}</p>
            </div>
            <p className="mb-4 mt-1 text-xs text-muted-foreground">El envío lo elegís en el próximo paso. Retirar en Rosario es gratis.</p>
            <Link href="/checkout" onClick={closeCart} className="block w-full bg-brand-green py-4 text-center text-sm font-bold tracking-widest text-brand-cream transition-colors hover:bg-green-mid">
              FINALIZAR COMPRA
            </Link>
            <Link href="/carrito" onClick={closeCart} className="mt-2 block w-full py-3 text-center text-sm underline-offset-4 hover:underline">
              Ver carrito
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
