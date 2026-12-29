"use client";

import { useState, useRef, useEffect } from "react";
import { Pencil, Trash2, Download, Search, X } from "lucide-react";
import useSWR from "swr";
import type { ProductAdmin } from "@/types";
import { getPurchasableColors } from "@/lib/stock";
import { formatARS, calculateMargin, normalizeText } from "@/lib/utils";
import { downloadCSV, downloadXLSX } from "@/lib/export/products";
import DeleteConfirmDialog from "./DeleteConfirmDialog";
import EditProductSheet from "./EditProductSheet";

const fetcher = (url: string) =>
  fetch(url).then((r) => r.json() as Promise<ProductAdmin[]>);

function MarginBadge({ value }: { value: number }) {
  const cls =
    value >= 40
      ? "bg-valmont-success/10 text-valmont-success"
      : value >= 20
      ? "bg-yellow-500/10 text-yellow-600"
      : "bg-valmont-error/10 text-valmont-error";
  return (
    <span className={`label-tag text-[10px] px-2 py-0.5 ${cls}`}>{value}%</span>
  );
}

const HEADERS = ["NOMBRE", "CATEGORÍA", "VENTA", "COSTO", "MARGEN", "STOCK", "ESTADO", ""];

export default function ProductsTable() {
  const { data: products, isLoading, mutate } = useSWR<ProductAdmin[]>(
    "/api/admin/products",
    fetcher
  );
  const [search,      setSearch]      = useState("");
  const [exportOpen,  setExportOpen]  = useState(false);
  const exportRef                     = useRef<HTMLDivElement>(null);
  const [toggling,    setToggling]    = useState<string | null>(null);
  const [editProduct, setEditProduct] = useState<ProductAdmin | null>(null);
  const [editOpen,    setEditOpen]    = useState(false);
  const [editKey,     setEditKey]     = useState(0);
  const [deleteProduct, setDeleteProduct] = useState<ProductAdmin | null>(null);
  const [deleteOpen,    setDeleteOpen]    = useState(false);
  const [deleting,      setDeleting]      = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);

  // Todas las palabras tienen que estar en el nombre, en cualquier orden.
  const words   = normalizeText(search).split(/\s+/).filter(Boolean);
  const visible = products?.filter((p) => {
    const name = normalizeText(p.name);
    return words.every((w) => name.includes(w));
  });

  function showToast(msg: string, type: "ok" | "err") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function togglePublished(id: string, current: boolean) {
    setToggling(id);
    const res = await fetch(`/api/admin/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: !current }),
    }).catch(() => null);
    if (!res?.ok) showToast("No se pudo cambiar el estado. Intentá de nuevo.", "err");
    await mutate();
    setToggling(null);
  }

  function openEdit(p: ProductAdmin) {
    setEditProduct(p);
    setEditKey((k) => k + 1);
    setEditOpen(true);
  }

  function openDelete(p: ProductAdmin) {
    setDeleteProduct(p);
    setDeleteOpen(true);
  }

  async function handleDelete() {
    if (!deleteProduct) return;
    setDeleting(true);
    const res = await fetch(`/api/admin/products/${deleteProduct.id}`, { method: "DELETE" });
    setDeleting(false);
    setDeleteOpen(false);

    if (res.ok) {
      showToast("Producto eliminado", "ok");
      await mutate();
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data.error ?? "No se pudo eliminar", "err");
    }
    setDeleteProduct(null);
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    }
    if (exportOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [exportOpen]);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="label-tag text-muted-foreground text-[10px] mb-1">GESTIÓN</p>
          <h1 className="font-bebas text-5xl">PRODUCTOS</h1>
        </div>

        {/* Botón Exportar */}
        <div ref={exportRef} className="relative shrink-0">
          <button
            onClick={() => setExportOpen((v) => !v)}
            disabled={isLoading}
            className="label-tag text-[11px] px-5 py-3 bg-brand-green text-brand-cream hover:bg-green-mid transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            <Download size={13} />
            EXPORTAR ▾
          </button>
          {exportOpen && (
            <div className="absolute right-0 top-full mt-1 z-50 bg-card border border-border shadow-md min-w-[140px]">
              <button
                onClick={() => { downloadCSV(products ?? []); setExportOpen(false); }}
                className="label-tag text-[11px] w-full text-left px-4 py-3 hover:bg-muted transition-colors"
              >
                CSV
              </button>
              <button
                onClick={() => { downloadXLSX(products ?? []).catch(console.error); setExportOpen(false); }}
                className="label-tag text-[11px] w-full text-left px-4 py-3 hover:bg-muted transition-colors"
              >
                Excel (XLSX)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Buscador por nombre */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="relative w-full sm:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape") setSearch(""); }}
            placeholder="Buscar producto por nombre"
            aria-label="Buscar producto por nombre"
            className="w-full border border-border bg-card py-2.5 pl-10 pr-10 text-base transition-colors focus:border-brand-green focus:outline-none sm:text-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Borrar búsqueda"
              className="absolute right-0 top-0 flex h-full w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
            >
              <X size={16} />
            </button>
          )}
        </div>
        {products && (
          <p role="status" className="text-sm text-muted-foreground">
            {words.length > 0 ? `${visible?.length ?? 0} de ${products.length}` : products.length} productos
          </p>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 text-sm font-medium shadow-lg ${
            toast.type === "ok"
              ? "bg-valmont-success text-white"
              : "bg-valmont-error text-white"
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="bg-card border border-border overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead className="border-b border-border">
            <tr>
              {HEADERS.map((h) => (
                <th
                  key={h}
                  className="label-tag text-[10px] text-muted-foreground text-left px-4 py-3"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? [...Array(6)].map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {HEADERS.slice(0, -1).map((h) => (
                      <td key={h} className="px-4 py-3">
                        <div className="h-4 bg-muted animate-pulse w-20" />
                      </td>
                    ))}
                    <td className="px-4 py-3" />
                  </tr>
                ))
              : products?.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground text-sm">
                      No hay productos cargados todavía.
                    </td>
                  </tr>
                )
              : visible?.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground text-sm">
                      Ningún producto se llama “{search.trim()}”.
                    </td>
                  </tr>
                )
              : visible?.map((p) => {
                  // Misma regla que el checkout y la tienda (ver lib/stock.ts)
                  const totalUnits = getPurchasableColors(p).reduce(
                    (sum, c) => sum + Object.values(c.stock).reduce((a, q) => a + (Number(q) || 0), 0),
                    0
                  );
                  const margin = calculateMargin(p.price_sale, p.price_cost);
                  return (
                    <tr
                      key={p.id}
                      className="border-b border-border last:border-0 hover:bg-muted/40 transition-colors"
                    >
                      <td className="px-4 py-3 font-medium max-w-[180px] truncate">{p.name}</td>
                      <td className="px-4 py-3 text-muted-foreground capitalize">{p.category}</td>
                      <td className="px-4 py-3">{formatARS(p.price_sale)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{formatARS(p.price_cost)}</td>
                      <td className="px-4 py-3"><MarginBadge value={margin} /></td>
                      <td className="px-4 py-3 text-muted-foreground">{totalUnits} u.</td>
                      <td className="px-4 py-3">
                        <span className={`label-tag text-[10px] px-2 py-0.5 ${
                          p.is_published
                            ? "bg-valmont-success/10 text-valmont-success"
                            : "bg-muted text-muted-foreground"
                        }`}>
                          {p.is_published ? "PUBLICADO" : "BORRADOR"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* EDITAR */}
                          <button
                            onClick={() => openEdit(p)}
                            className="label-tag text-[10px] px-3 py-1 border border-brand-green text-brand-green hover:bg-brand-green/10 transition-colors flex items-center gap-1"
                          >
                            <Pencil size={11} /> EDITAR
                          </button>
                          {/* PUBLICAR / DESPUBLICAR */}
                          <button
                            onClick={() => togglePublished(p.id, p.is_published)}
                            disabled={toggling === p.id}
                            className={`label-tag text-[10px] px-3 py-1 border transition-colors disabled:opacity-50 ${
                              p.is_published
                                ? "border-valmont-error text-valmont-error hover:bg-valmont-error/10"
                                : "border-valmont-success text-valmont-success hover:bg-valmont-success/10"
                            }`}
                          >
                            {toggling === p.id ? "..." : p.is_published ? "DESPUBLICAR" : "PUBLICAR"}
                          </button>
                          {/* ELIMINAR */}
                          <button
                            onClick={() => openDelete(p)}
                            className="label-tag text-[10px] px-3 py-1 border border-valmont-error text-valmont-error hover:bg-valmont-error/10 transition-colors flex items-center gap-1"
                          >
                            <Trash2 size={11} /> ELIMINAR
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>

      {/* Edit Sheet */}
      <EditProductSheet
        key={editKey}
        product={editProduct}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSaved={async () => {
          showToast("Producto actualizado", "ok");
          await mutate();
        }}
      />

      {/* Delete Dialog */}
      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="¿Eliminar producto?"
        description={`Esta acción no se puede deshacer. El producto "${deleteProduct?.name}" será eliminado permanentemente.`}
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}
