"use client";

import { useState } from "react";
import { MapPin, Store, Truck } from "lucide-react";
import { useCartStore } from "@/store/cart";
import { FIXED_OPTIONS, isNational, nationalOption, type NationalKind } from "@/lib/shipping";
import { formatARS } from "@/lib/utils";

const ICONS: Record<string, typeof Truck> = { rosario: MapPin, retiro_local: Store };

const price = (cost: number) => (cost === 0 ? "Gratis" : formatARS(cost));

function Radio({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${on ? "border-brand-green" : "border-muted-foreground/50"}`}
    >
      <span className={`h-2 w-2 rounded-full bg-brand-green transition-transform duration-200 ${on ? "scale-100" : "scale-0"}`} />
    </span>
  );
}

/** Forma de entrega. La usan el carrito y el checkout, con el mismo estado. */
export default function ShippingSelector({ onCpChange }: { onCpChange?: (cp: string) => void }) {
  const { shippingType, shippingCp, setShipping } = useCartStore();
  const [open, setOpen] = useState(isNational(shippingType));

  const national = isNational(shippingType);
  const showNational = open || national;
  const quotes = (["sucursal", "domicilio"] as NationalKind[]).map((k) => nationalOption(k, shippingCp));
  const card = (on: boolean) =>
    `flex w-full items-center gap-3 border p-4 text-left transition-colors ${
      on ? "border-brand-green bg-brand-green/[0.04]" : "border-border hover:border-brand-green/60"
    }`;

  return (
    <div role="radiogroup" aria-label="Forma de entrega" className="flex flex-col gap-2">
      {FIXED_OPTIONS.map((opt) => {
        const on = shippingType === opt.type;
        const Icon = ICONS[opt.type] ?? Truck;
        return (
          <button
            key={opt.type}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => { setShipping(opt.type); setOpen(false); }}
            className={card(on)}
          >
            <Radio on={on} />
            <Icon size={18} strokeWidth={1.5} className="shrink-0 text-brand-green" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{opt.label}</span>
              <span className="block text-xs text-muted-foreground">{opt.days_label}</span>
            </span>
            <span className="shrink-0 text-sm font-medium">{price(opt.cost)}</span>
          </button>
        );
      })}

      <div>
        <button
          type="button"
          role="radio"
          aria-checked={national}
          onClick={() => { setOpen(true); if (!national) setShipping(quotes[1] ? "nacional_domicilio" : null); }}
          className={card(national || open)}
        >
          <Radio on={national} />
          <Truck size={18} strokeWidth={1.5} className="shrink-0 text-brand-green" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Envío a todo el país</span>
            <span className="block text-xs text-muted-foreground">Andreani · 5-8 días hábiles · Un solo envío por pedido</span>
          </span>
        </button>

        {showNational && (
          <div className="space-y-3 border border-t-0 border-border p-4">
            <label className="block">
              <span className="mb-1.5 block text-xs text-muted-foreground">Tu código postal</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                value={shippingCp}
                onChange={(e) => {
                  const cp = e.target.value.replace(/\D/g, "").slice(0, 4);
                  const valid = !!nationalOption("domicilio", cp);
                  setShipping(national || !valid ? shippingType : "nacional_domicilio", cp);
                  onCpChange?.(cp);
                }}
                placeholder="Ej: 1900"
                maxLength={4}
                className="w-full border border-border bg-background px-3 py-2.5 text-base transition-colors focus:border-brand-green focus:outline-none sm:text-sm"
              />
            </label>

            {quotes[0] && quotes[1] ? (
              quotes.map((q) => q && (
                <button
                  key={q.type}
                  type="button"
                  role="radio"
                  aria-checked={shippingType === q.type}
                  onClick={() => setShipping(q.type)}
                  className={`flex w-full items-center gap-3 border px-3 py-3 text-left text-sm transition-colors ${
                    shippingType === q.type ? "border-brand-green bg-brand-green/[0.04]" : "border-border hover:border-brand-green/60"
                  }`}
                >
                  <Radio on={shippingType === q.type} />
                  <span className="flex-1">{q.type === "nacional_sucursal" ? "Retiro en sucursal de Andreani" : "A tu domicilio"}</span>
                  <span className="font-medium">{price(q.cost)}</span>
                </button>
              ))
            ) : (
              <p className={`text-xs ${shippingCp.length === 4 ? "text-valmont-error" : "text-muted-foreground"}`}>
                {shippingCp.length === 4
                  ? "No tenemos tarifa para ese código postal. Escribinos y lo resolvemos."
                  : "Ingresá los 4 números para ver el costo."}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
