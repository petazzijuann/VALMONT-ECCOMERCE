import Link from "next/link";
import { X } from "lucide-react";
import { shopHref, type ShopFilters } from "@/lib/site";

export default function TiendaHeader({ title, count, filters }: { title: string; count: number; filters: ShopFilters }) {
  const { q } = filters;
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 md:mb-7">
      <h1 className="text-balance break-words font-bebas text-6xl leading-[0.9] md:text-8xl">{q ? `“${q}”` : title}</h1>
      <p className="flex items-center gap-4 pb-1 text-sm text-muted-foreground">
        {count} {count === 1 ? "prenda" : "prendas"}
        {q && (
          <Link href={shopHref({ ...filters, q: undefined })} className="flex items-center gap-1 text-foreground underline-offset-4 hover:underline">
            <X size={14} /> Borrar búsqueda
          </Link>
        )}
      </p>
    </header>
  );
}
