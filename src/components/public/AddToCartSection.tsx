"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check, ShoppingBag } from "lucide-react";
import { useCartStore } from "@/store/cart";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { isMultiColor, productHasStock, sizesInStock, sortSizes } from "@/lib/stock";
import QuantityStepper from "@/components/checkout/QuantityStepper";
import type { ProductPublic, StockMap } from "@/types";

interface Props {
  product: ProductPublic;
  selectedColor: string | null;
  onColorChange?: (color: string) => void;
}

function stockMessage(units: number): string | null {
  if (units === 1) return "Es la última unidad en este talle.";
  if (units <= 3) return `Quedan ${units} unidades en este talle.`;
  return null;
}

export default function AddToCartSection({ product, selectedColor, onColorChange }: Props) {
  const variants      = product.color_variants;
  const multiColor    = isMultiColor(variants);
  const activeVariant = variants.find((v) => v.name === selectedColor);
  // Misma regla que el checkout: multicolor → stock del color; si no → stock general.
  const activeStock   = (multiColor ? (activeVariant?.stock ?? product.stock) : product.stock) as StockMap;
  const activeImage   = activeVariant?.images?.[0] ?? product.images[0] ?? "";
  const color         = multiColor ? selectedColor : null;

  // Solo se ofrecen talles y colores con stock.
  const sizes  = sortSizes(sizesInStock(activeStock));
  const colors = variants.filter((v) => sizesInStock(v.stock).length > 0);

  const [picked, setPicked]     = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded]       = useState(false);
  const [askSize, setAskSize]   = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const { addItem, openCart } = useCartStore();
  const cartItems = useCartStore((s) => s.items);

  // Si hay un solo talle, ya queda elegido.
  const size  = picked && sizes.includes(picked) ? picked : sizes.length === 1 ? sizes[0] : null;
  const units = size ? activeStock[size] ?? 0 : 0;
  const inCart = cartItems.find(
    (i) => i.product_id === product.id && i.size === size && (i.color ?? null) === color
  )?.quantity ?? 0;
  const allInCart = !!size && inCart >= units;

  function handleAddToCart() {
    if (!size) { setAskSize(true); return; }
    if (allInCart) { openCart(); return; }
    addItem({
      product_id: product.id,
      slug:       product.slug,
      name:       product.name,
      image:      activeImage,
      size,
      color,
      price:      product.price_sale,
      quantity,
      max:        units,
    });
    setQuantity(1);
    setAdded(true);
    timer.current = setTimeout(() => setAdded(false), 1600);
  }

  if (!productHasStock(product)) {
    return (
      <div className="border border-border px-6 py-5">
        <p className="font-medium">Se agotó</p>
        <p className="mt-1 text-sm text-muted-foreground">Más abajo te dejamos prendas parecidas que sí tenemos.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {variants.length > 1 && onColorChange && (
        <fieldset>
          <legend className="mb-3 text-sm">
            <span className="text-muted-foreground">Color:</span> <span className="font-medium">{selectedColor}</span>
          </legend>
          <div className="flex flex-wrap gap-3">
            {colors.map((v) => {
              const active = selectedColor === v.name;
              return (
                <button
                  key={v.name}
                  type="button"
                  aria-pressed={active}
                  aria-label={`Color ${v.name}`}
                  title={v.name}
                  onClick={() => { onColorChange(v.name); setQuantity(1); }}
                  className={`relative h-[76px] w-[57px] overflow-hidden bg-muted outline outline-offset-2 transition-[outline-color] duration-200 ${
                    active ? "outline-2 outline-brand-green" : "outline-border hover:outline-brand-green/60"
                  }`}
                >
                  {v.images[0]
                    ? <Image src={v.images[0]} alt="" fill loader={cloudinaryLoader} sizes="57px" className="object-cover" />
                    : <span className="text-xs">{v.name}</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="mb-3 text-sm">
          <span className="text-muted-foreground">Talle:</span>{" "}
          <span className="font-medium">{size === "UNICO" ? "Único" : size ?? "elegí el tuyo"}</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => {
            const active = size === s;
            return (
              <button
                key={s}
                id={`size-btn-${product.id}-${s}`}
                type="button"
                aria-pressed={active}
                onClick={() => { setPicked(s); setQuantity(1); setAskSize(false); }}
                className={`h-12 min-w-14 border px-4 text-sm font-medium transition-colors ${
                  active
                    ? "border-brand-green bg-brand-green text-brand-cream"
                    : askSize
                    ? "border-valmont-error hover:border-brand-green"
                    : "border-border hover:border-brand-green"
                }`}
              >
                {s === "UNICO" ? "Único" : s}
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className={`mt-3 min-h-5 text-sm ${askSize && !size ? "text-valmont-error" : "text-brand-green"}`}>
          {askSize && !size ? "Primero elegí un talle." : size ? stockMessage(units) : null}
        </p>
      </fieldset>

      <div className="flex gap-3">
        {units > 1 && !allInCart && (
          <QuantityStepper
            value={quantity}
            max={units - inCart}
            label="Cantidad"
            onChange={(q) => setQuantity(Math.max(1, q))}
          />
        )}
        <button
          id="add-to-cart-btn"
          type="button"
          onClick={handleAddToCart}
          className="flex flex-1 items-center justify-center gap-3 bg-brand-green py-4 text-sm font-bold tracking-widest text-brand-cream transition-[background-color,transform] duration-200 hover:bg-green-mid active:scale-[0.99]"
        >
          {added ? <><Check size={18} /> AGREGADO</>
            : allInCart ? <><ShoppingBag size={18} /> YA ESTÁ EN TU CARRITO</>
            : <><ShoppingBag size={18} /> AGREGAR AL CARRITO</>}
        </button>
      </div>
    </div>
  );
}
