import Link from "next/link";
import { ShoppingBag } from "lucide-react";

const LINKS = [
  { href: "/tienda?categoria=remeras", label: "Remeras" },
  { href: "/tienda?categoria=pantalones", label: "Pantalones" },
  { href: "/tienda?categoria=buzos", label: "Buzos" },
];

export default function EmptyCart() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center md:py-32">
      <ShoppingBag size={44} strokeWidth={1} className="mb-6 text-brand-green" />
      <h1 className="font-bebas text-5xl leading-none md:text-6xl">Tu carrito está vacío</h1>
      <p className="mt-4 text-muted-foreground">
        La mayoría de las prendas tiene pocas unidades por talle. Si algo te gustó, no lo dejes para mañana.
      </p>
      <Link
        href="/tienda"
        className="mt-8 inline-block bg-brand-green px-10 py-4 text-sm font-bold tracking-widest text-brand-cream transition-colors hover:bg-green-mid"
      >
        IR A LA TIENDA
      </Link>
      <div className="mt-6 flex gap-6">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="border-b border-border pb-0.5 text-sm transition-colors hover:border-brand-green">
            {l.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
