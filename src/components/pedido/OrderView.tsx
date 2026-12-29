import Image from "next/image";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { formatARS } from "@/lib/utils";
import { isPickup } from "@/lib/shipping";
import CopyRow from "@/components/pedido/CopyRow";
import ProofUpload from "@/components/pedido/ProofUpload";
import type { CustomerAddress, OrderItem } from "@/types";

// Va en `components` y no en la página porque Tailwind no detecta clases
// nuevas dentro de carpetas con corchetes ([id], [slug]).

const HEADLINE: Record<string, { title: string; text: string }> = {
  pending_payment:   { title: "¡Gracias por tu compra!", text: "Ya reservamos tus prendas. Falta un paso: la transferencia." },
  payment_confirmed: { title: "Pago confirmado", text: "Estamos preparando tu pedido. Te escribimos para coordinar la entrega." },
  shipped:           { title: "Tu pedido está en camino", text: "Ya lo despachamos." },
  delivered:         { title: "Pedido entregado", text: "Ojalá lo disfrutes. Si subís una foto, etiquetanos." },
  cancelled:         { title: "Pedido cancelado", text: "Si es un error, escribinos y lo vemos." },
};

const STEPS = ["pending_payment", "payment_confirmed", "shipped", "delivered"];

export interface OrderViewProps {
  order: {
    id: string;
    status: string;
    payment_method: string;
    customer_name: string;
    customer_phone: string;
    address: CustomerAddress;
    items: (OrderItem & { image: string | null })[];
    total: number;
    discount: number;
    coupon_code: string | null;
    shipping_method: string | null;
    shipping_label: string | null;
    shipping_days: string | null;
    shippingCost: number;
    hasProof: boolean;
  };
  bank: { alias: string; cbu: string; holder: string };
  phone?: string;
  instagram?: string;
}

export default function OrderView({ order, bank, phone, instagram }: OrderViewProps) {
  const { items, address, total, discount, shippingCost } = order;
  const code    = order.id.slice(0, 8).toUpperCase();
  const pickup  = isPickup(order.shipping_method);
  const pending = order.status === "pending_payment";
  const head    = HEADLINE[order.status] ?? HEADLINE.pending_payment;
  const step    = STEPS.indexOf(order.status);
  const labels  = ["Pedido recibido", "Pago confirmado", pickup ? "Listo para retirar" : "En camino", "Entregado"];
  const waLink  = phone
    ? `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(`¡Hola! Te escribo por mi pedido #${code} (${formatARS(total)}).`)}`
    : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <header className="mb-10 max-w-2xl">
        <p className="mb-3 text-sm text-muted-foreground">Pedido #{code}</p>
        <h1 className="font-bebas text-5xl leading-[0.95] md:text-7xl">{head.title}</h1>
        <p className="mt-3 text-muted-foreground md:text-lg">{head.text}</p>
      </header>

      {step >= 0 && (
        <ol className="mb-12 grid grid-cols-4 gap-2" aria-label="Estado del pedido">
          {labels.map((label, i) => (
            <li key={label} aria-current={i === step ? "step" : undefined}>
              <span className={`block h-1 ${i <= step ? "bg-brand-green" : "bg-border"}`} />
              <span className={`mt-2 flex items-start gap-1 text-xs leading-tight sm:text-sm ${i <= step ? "font-medium" : "text-muted-foreground"}`}>
                {i <= step && <Check size={14} className="mt-0.5 hidden shrink-0 text-brand-green sm:block" />}
                {label}
              </span>
            </li>
          ))}
        </ol>
      )}
      {order.status === "cancelled" && (
        <p className="mb-12 flex items-center gap-2 text-sm text-valmont-error"><X size={16} /> Las prendas volvieron a la tienda.</p>
      )}

      <div className={`grid grid-cols-1 gap-8 ${pending ? "lg:grid-cols-2" : ""}`}>
        {pending && order.payment_method === "transfer" && (
          <section className="self-start bg-brand-green p-6 text-brand-cream sm:p-8">
            <h2 className="mb-2 font-bebas text-3xl leading-none">Transferí {formatARS(total)}</h2>
            <p className="mb-4 text-sm text-cream-dark">Copiá los datos en tu banco o billetera y después subí el comprobante.</p>
            <CopyRow label="Alias" value={bank.alias} />
            <CopyRow label="CBU" value={bank.cbu} />
            <CopyRow label="Titular" value={bank.holder} />
            <CopyRow label="Monto exacto" value={formatARS(total)} copy={String(total)} />
            <div className="mt-6">
              <ProofUpload orderId={order.id} uploaded={order.hasProof} />
            </div>
            {(waLink || instagram) && (
              <p className="mt-5 text-sm text-cream-dark">
                ¿Alguna duda? Escribinos por{" "}
                {waLink && <a href={waLink} target="_blank" rel="noopener noreferrer" className="text-brand-cream underline underline-offset-4">WhatsApp</a>}
                {waLink && instagram && " o "}
                {instagram && <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener noreferrer" className="text-brand-cream underline underline-offset-4">Instagram</a>}
                . Guardá el link de esta página para volver a ver tu pedido.
              </p>
            )}
          </section>
        )}

        <section className="border border-border bg-white p-6 sm:p-8">
          <h2 className="mb-5 font-bebas text-2xl leading-none">Resumen</h2>
          <ul className="mb-5 flex flex-col gap-4">
            {items.map((item, i) => (
                <li key={i} className="flex items-center gap-4">
                  <div className="relative h-20 w-[60px] shrink-0 overflow-hidden bg-muted">
                    {item.image && <Image src={item.image} alt="" fill loader={cloudinaryLoader} sizes="60px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium">{item.name}</p>
                    <p className="text-muted-foreground">
                      Talle {item.size}{item.color && item.color !== "Único" ? ` · ${item.color}` : ""} · ×{item.qty}
                    </p>
                  </div>
                  <span className="text-sm">{formatARS(item.price * item.qty)}</span>
                </li>
            ))}
          </ul>
          <dl className="flex flex-col gap-2 border-t border-border pt-4 text-sm">
            {discount > 0 && (
              <div className="flex justify-between text-brand-green"><dt>Cupón {order.coupon_code}</dt><dd>−{formatARS(discount)}</dd></div>
            )}
            {order.shipping_method && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{order.shipping_label ?? "Envío"}</dt>
                <dd className="shrink-0">{shippingCost > 0 ? formatARS(shippingCost) : "Gratis"}</dd>
              </div>
            )}
            <div className="mt-2 flex items-baseline justify-between border-t border-border pt-4">
              <dt className="label-tag">Total</dt><dd className="price-text text-2xl">{formatARS(total)}</dd>
            </div>
          </dl>
          <div className="mt-6 border-t border-border pt-5 text-sm text-muted-foreground">
            <p className="mb-1 font-medium text-foreground">{pickup ? "Retiro en el local" : "Entrega"}</p>
            <p>{order.customer_name} · {order.customer_phone}</p>
            {pickup
              ? <p>{order.shipping_days}</p>
              : <p>{address.street}, {address.city}, {address.province} ({address.zip})</p>}
          </div>
        </section>
      </div>

      <div className="mt-12">
        <Link href="/tienda" className="border-b border-brand-green pb-1 text-sm font-medium text-brand-green transition-opacity hover:opacity-60">
          Seguir mirando la tienda →
        </Link>
      </div>
    </div>
  );
}
