import type { Metadata } from "next";
import TiendaHeader from "@/components/public/TiendaHeader";
import FiltrosBarra from "@/components/public/FiltrosBarra";
import TiendaProductGrid from "@/components/public/TiendaProductGrid";
import { queryCatalog } from "@/lib/catalog";

const CATEGORY_LABELS: Record<string, string> = {
  remeras:    "Remeras",
  pantalones: "Pantalones",
  buzos:      "Buzos",
  accesorios: "Accesorios",
};

type SearchParams = Promise<{ categoria?: string; talle?: string; q?: string }>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { categoria } = await searchParams;
  const catLabel = categoria ? CATEGORY_LABELS[categoria] : null;
  return {
    title: catLabel ?? "Tienda",
    description: catLabel
      ? `Comprá ${catLabel.toLowerCase()} VALMONT. Indumentaria urbano-elegante argentina.`
      : "Explorá la colección completa VALMONT. Remeras, pantalones, buzos, accesorios y calzado.",
  };
}

export default async function TiendaPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { categoria, talle, q } = await searchParams;
  // Solo la primera página se renderiza en el servidor; el resto llega con
  // scroll infinito desde /api/catalog.
  const page = await queryCatalog({ category: categoria, size: talle, q });
  const filtersKey = `${categoria ?? ""}|${talle ?? ""}|${q ?? ""}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16">
      <FiltrosBarra categoria={categoria} talle={talle} q={q} />
      <div className="pt-8">
        <TiendaHeader count={page.total} query={q} />
        <TiendaProductGrid
          key={filtersKey}
          initialProducts={page.items}
          initialNextOffset={page.nextOffset}
          filters={{ categoria, talle, q }}
        />
      </div>
    </div>
  );
}
