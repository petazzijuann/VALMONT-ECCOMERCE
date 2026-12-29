import Link from "next/link";
import ProductCard from "./ProductCard";
import type { ProductPublic } from "@/types";

/** Fila de prendas: grilla en compu, se desliza con el dedo en el celular. */
export default function RelatedProducts({
  title, href, linkLabel, products,
}: { title: string; href: string; linkLabel: string; products: ProductPublic[] }) {
  if (products.length === 0) return null;
  return (
    <section className="mt-20 md:mt-28">
      <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
        <h2 className="font-bebas text-4xl leading-none md:text-5xl">{title}</h2>
        <Link href={href} className="shrink-0 border-b border-border pb-0.5 text-sm transition-colors hover:border-brand-green">
          {linkLabel}
        </Link>
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0">
        {products.map((p) => (
          <div key={p.id} className="w-[62vw] shrink-0 snap-center sm:w-auto">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}
