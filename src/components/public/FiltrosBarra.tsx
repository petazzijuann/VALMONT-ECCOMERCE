"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATEGORIES, shopHref, type ShopFilters } from "@/lib/site";
import type { FilterOption } from "@/lib/catalog";

interface Props {
  filters: ShopFilters;
  options: FilterOption[];
}

/** Categorías, talles y orden. Solo ofrece lo que hoy tiene stock. */
export default function FiltrosBarra({ filters, options }: Props) {
  const router = useRouter();
  const { categoria, talle, orden } = filters;
  const active = options.find((o) => o.category === (categoria ?? "todos"));
  const all = options.find((o) => o.category === "todos");
  const categories = CATEGORIES.filter((c) => c.value === categoria || options.some((o) => o.category === c.value));

  function categoryHref(value?: string) {
    const target = options.find((o) => o.category === (value ?? "todos"));
    // Un talle que no existe en la otra categoría (42 en remeras) se saca solo.
    return shopHref({ ...filters, categoria: value, talle: talle && target?.sizes.includes(talle) ? talle : undefined });
  }

  const tab = (on: boolean) =>
    `shrink-0 border-b-2 py-3 text-sm transition-colors ${
      on ? "border-brand-green font-medium" : "border-transparent text-muted-foreground hover:text-foreground"
    }`;

  return (
    <div className="sticky top-24 z-40 -mx-4 border-b border-border bg-background/95 backdrop-blur-sm sm:-mx-6 lg:-mx-8">
      <div className="flex flex-col px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-8">
        <nav aria-label="Categorías" className="-mb-px flex gap-6 overflow-x-auto scrollbar-none">
          <Link href={categoryHref()} scroll={false} aria-current={!categoria ? "page" : undefined} className={tab(!categoria)}>
            Todo {all && <span className="text-xs text-muted-foreground">{all.count}</span>}
          </Link>
          {categories.map((c) => (
            <Link key={c.value} href={categoryHref(c.value)} scroll={false} aria-current={categoria === c.value ? "page" : undefined} className={tab(categoria === c.value)}>
              {c.label} <span className="text-xs text-muted-foreground">{options.find((o) => o.category === c.value)?.count ?? 0}</span>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4 border-t border-border py-2 lg:border-t-0">
          <div role="group" aria-label="Talles" className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto scrollbar-none">
            {active?.sizes.map((size) => {
              const on = talle === size;
              return (
                <Link
                  key={size}
                  href={shopHref({ ...filters, talle: on ? undefined : size })}
                  scroll={false}
                  aria-label={`Talle ${size}${on ? ", quitar filtro" : ""}`}
                  className={`flex h-9 min-w-10 shrink-0 items-center justify-center border px-2.5 text-xs font-medium transition-colors ${
                    on ? "border-brand-green bg-brand-green text-brand-cream" : "border-border hover:border-brand-green"
                  }`}
                >
                  {size === "UNICO" ? "Único" : size}
                </Link>
              );
            })}
          </div>
          <select
            aria-label="Ordenar"
            value={orden ?? ""}
            onChange={(e) => router.push(shopHref({ ...filters, orden: e.target.value || undefined }), { scroll: false })}
            className="h-9 shrink-0 border border-border bg-background px-2 text-xs font-medium focus:border-brand-green focus:outline-none"
          >
            <option value="">Lo último</option>
            <option value="precio-asc">Menor precio</option>
            <option value="precio-desc">Mayor precio</option>
          </select>
        </div>
      </div>
    </div>
  );
}
