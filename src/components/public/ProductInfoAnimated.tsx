import { ChevronDown, CreditCard, Store, Truck } from "lucide-react";
import { INSTAGRAM_URL } from "@/lib/site";
import { formatARS } from "@/lib/utils";
import AddToCartSection from "./AddToCartSection";
import type { ProductPublic } from "@/types";

interface Props {
  product: ProductPublic;
  selectedColor?: string | null;
  onColorChange?: (color: string) => void;
}

const PERKS = [
  { icon: Truck,      text: "Envíos en Rosario y a todo el país por Andreani" },
  { icon: Store,      text: "Retiro gratis en Rosario" },
  { icon: CreditCard, text: "Pagás por transferencia bancaria" },
];

function Detail({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-b border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown size={18} strokeWidth={1.5} className="transition-transform duration-300 group-open:rotate-180" />
      </summary>
      <div className="space-y-2 pb-5 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </details>
  );
}

export default function ProductInfoAnimated({ product, selectedColor, onColorChange }: Props) {
  return (
    <div className="card-reveal flex flex-col gap-8 md:sticky md:top-28 md:self-start">
      <div>
        <h1 className="text-balance font-bebas text-5xl leading-[0.95] lg:text-6xl">{product.name}</h1>
        <p className="price-text mt-3 text-2xl">{formatARS(product.price_sale)}</p>
      </div>

      <AddToCartSection
        product={product}
        selectedColor={selectedColor ?? null}
        onColorChange={onColorChange}
      />

      <ul className="flex flex-col gap-3 border-y border-border py-5 text-sm">
        {PERKS.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3">
            <Icon size={18} strokeWidth={1.5} className="shrink-0 text-brand-green" /> {text}
          </li>
        ))}
      </ul>

      <div className="-mt-8">
        {product.description && (
          <Detail title="Descripción" open>
            <p className="max-w-prose">{product.description}</p>
          </Detail>
        )}
        <Detail title="¿Qué talle me conviene?">
          <p>
            Lo más seguro es comparar con una prenda tuya que te quede bien: apoyala estirada sobre una mesa y medí el
            ancho de axila a axila y el largo (en pantalones, la cintura y el largo de pierna).
          </p>
          <p>
            Mandanos esas medidas y te decimos qué talle elegir en esta prenda.{" "}
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="text-brand-green underline underline-offset-4">
              Escribinos por Instagram
            </a>
          </p>
        </Detail>
        <Detail title="Envíos y pago">
          <p>En Rosario coordinamos la fecha de entrega con vos, o lo retirás gratis en España 1541.</p>
          <p>Al resto del país va por Andreani y tarda entre 5 y 8 días hábiles. En el carrito ves el costo con tu código postal.</p>
          <p>Pagás por transferencia: al confirmar te mostramos los datos y reservamos la prenda.</p>
        </Detail>
      </div>
    </div>
  );
}
