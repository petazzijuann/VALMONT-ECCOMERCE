import { MapPin, ShoppingBag, Wallet } from "lucide-react";

const STEPS = [
  { icon: ShoppingBag, title: "Elegís y confirmás", text: "Al confirmar el pedido te guardamos las prendas. No hace falta crear una cuenta." },
  { icon: Wallet,      title: "Transferís",         text: "Te mostramos el alias y el CBU para copiar con un toque, y subís el comprobante ahí mismo." },
  { icon: MapPin,      title: "Lo recibís",         text: "Retirás gratis en Rosario, te lo llevamos en la ciudad o va por Andreani a todo el país." },
];

/** Cómo es comprar: baja la duda de quien entra por primera vez. */
export default function ComoComprar() {
  return (
    <section aria-label="Cómo comprar" className="bg-background">
      <ol className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 md:grid-cols-3 md:gap-12 md:py-20 lg:px-8">
        {STEPS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-4 md:flex-col">
            <Icon size={28} strokeWidth={1.25} className="mt-1 shrink-0 text-brand-green" />
            <div>
              <h2 className="font-bebas text-3xl leading-none">{title}</h2>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
