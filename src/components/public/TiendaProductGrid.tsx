"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import ProductCard from "./ProductCard";
import ProductCardSkeleton from "./ProductCardSkeleton";
import type { ShopFilters } from "@/lib/site";
import type { ProductPublic } from "@/types";

interface Props {
  initialProducts: ProductPublic[];
  initialNextOffset: number | null;
  filters: ShopFilters;
}

/**
 * Grilla de la tienda con scroll infinito: el servidor manda los primeros
 * 12 productos y, cuando el usuario se acerca al final, se piden los
 * siguientes a /api/catalog. Cada tarjeta entra con una animación corta
 * (máx. ~0,4 s de retraso), en lugar de esperar a que entren todas.
 */
export default function TiendaProductGrid({ initialProducts, initialNextOffset, filters }: Props) {
  const [products, setProducts] = useState(initialProducts);
  const [nextOffset, setNextOffset] = useState(initialNextOffset);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || nextOffset === null) return;
    loadingRef.current = true;
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams({ offset: String(nextOffset) });
      if (filters.categoria) params.set("categoria", filters.categoria);
      if (filters.talle) params.set("talle", filters.talle);
      if (filters.q) params.set("q", filters.q);
      if (filters.orden) params.set("orden", filters.orden);
      const res = await fetch(`/api/catalog?${params}`);
      if (!res.ok) throw new Error(String(res.status));
      const page: { items: ProductPublic[]; nextOffset: number | null } = await res.json();
      setProducts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...page.items.filter((p) => !seen.has(p.id))];
      });
      setNextOffset(page.nextOffset);
    } catch {
      setError(true);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [nextOffset, filters.categoria, filters.talle, filters.q, filters.orden]);

  // Pide la página siguiente un poco antes de llegar al final (600px).
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || nextOffset === null || error) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadMore(); },
      { rootMargin: "600px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, nextOffset, error]);

  if (products.length === 0) {
    return (
      <div className="py-24 text-center animate-[fadeSlideUp_0.6s_ease-out_both]">
        <p className="mb-3 font-bebas text-4xl">No encontramos prendas</p>
        <p className="mb-8 text-muted-foreground">Probá con otro talle o categoría: ahora mismo no hay stock con estos filtros.</p>
        <Link
          href="/tienda"
          className="inline-block bg-brand-green text-brand-cream px-8 py-3 font-bold tracking-widest text-sm hover:bg-green-mid transition-colors"
        >
          VER TODO
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-10">
        {products.map((product, i) => (
          <div
            key={product.id}
            className="tienda-card card-reveal"
            style={{ animationDelay: `${(i % 12) * 35}ms` }}
          >
            <ProductCard product={product} priority={i < 2} />
          </div>
        ))}
        {loading &&
          Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={`sk-${i}`} />)}
      </div>

      <div ref={sentinelRef} aria-hidden className="h-px" />

      {error && (
        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={loadMore}
            className="label-tag border border-border px-6 py-3 hover:border-brand-green transition-colors"
          >
            NO SE PUDIERON CARGAR MÁS · REINTENTAR
          </button>
        </div>
      )}

      {nextOffset === null && products.length > 12 && (
        <p className="mt-16 text-center label-tag text-muted-foreground">
          Viste toda la colección
        </p>
      )}
    </>
  );
}
