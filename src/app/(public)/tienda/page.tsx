import type { Metadata } from "next";
import TiendaHeader from "@/components/public/TiendaHeader";
import FiltrosBarra from "@/components/public/FiltrosBarra";
import TiendaProductGrid from "@/components/public/TiendaProductGrid";
import { getFilterOptions, queryCatalog } from "@/lib/catalog";
import { categoryLabel, type ShopFilters } from "@/lib/site";

type SearchParams = Promise<ShopFilters>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { categoria } = await searchParams;
  const catLabel = categoryLabel(categoria);
  return {
    title: catLabel ?? "Tienda",
    alternates: { canonical: catLabel ? `/tienda?categoria=${categoria}` : "/tienda" },
    description: catLabel
      ? `Comprá ${catLabel.toLowerCase()} VALMONT. Indumentaria urbano-elegante argentina.`
      : "Explorá la colección completa VALMONT. Remeras, pantalones, buzos y accesorios.",
  };
}

export default async function TiendaPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const filters = await searchParams;
  const { categoria, talle, q, orden } = filters;
  // Solo la primera página se renderiza en el servidor; el resto llega con
  // scroll infinito desde /api/catalog.
  const [page, options] = await Promise.all([
    queryCatalog({ category: categoria, size: talle, q, sort: orden }),
    getFilterOptions(q),
  ]);
  const filtersKey = [categoria, talle, q, orden].join("|");

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 md:pt-12 lg:px-8">
      <TiendaHeader title={categoryLabel(categoria) ?? "Toda la tienda"} count={page.total} filters={{ categoria, talle, q, orden }} />
      <FiltrosBarra filters={{ categoria, talle, q, orden }} options={options} />
      <div className="pt-6">
        <TiendaProductGrid
          key={filtersKey}
          initialProducts={page.items}
          initialNextOffset={page.nextOffset}
          filters={{ categoria, talle, q, orden }}
        />
      </div>
    </div>
  );
}
