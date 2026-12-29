"use client";

import { useState } from "react";
import useSWR from "swr";
import { formatARS } from "@/lib/utils";
import type { OrderItem } from "@/types";
import DeleteConfirmDialog from "./DeleteConfirmDialog";

type AdminOrderItem = OrderItem & { image?: string | null };

interface AdminOrder {
  id: string;
  customer_name:    string;
  customer_email:   string;
  customer_phone:   string;
  customer_address: { street: string; city: string; province: string; zip: string };
  items: AdminOrderItem[];
  total_amount: number;
  payment_method: string;
  status: string;
  created_at: string;
  shipping_method:       string | null;
  shipping_cost:         number | null;
  shipping_days_label:   string | null;
  shipping_carrier_name: string | null;
  andreani_tracking_id:  string | null;
  coupon_code:           string | null;
  discount_amount:       number | null;
  payment_proof_url:     string | null;
}

const fetcher = (url: string) => fetch(url).then((r) => r.json() as Promise<AdminOrder[]>);

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  pending_payment:   { label: "PENDIENTE",  cls: "bg-yellow-500/10 text-yellow-600" },
  payment_confirmed: { label: "CONFIRMADO", cls: "bg-valmont-success/10 text-valmont-success" },
  cancelled:         { label: "RECHAZADO",  cls: "bg-valmont-error/10 text-valmont-error" },
  shipped:           { label: "ENVIADO",    cls: "bg-brand-green/10 text-brand-green" },
  delivered:         { label: "ENTREGADO",  cls: "bg-muted text-muted-foreground" },
};

const DELETABLE = ["pending_payment", "cancelled"];

type OrderAction = "confirm" | "reject" | "ship" | "deliver";

const ACTION_DONE: Record<OrderAction, string> = {
  confirm: "Pago confirmado",
  reject:  "Pedido rechazado: el stock volvió a la tienda",
  ship:    "Pedido marcado como enviado",
  deliver: "Pedido marcado como entregado",
};

export default function OrdersTable() {
  const { data: orders, isLoading, mutate } = useSWR<AdminOrder[]>("/api/admin/orders", fetcher);
  const [acting,      setActing]      = useState<string | null>(null);
  const [deleteOrder, setDeleteOrder] = useState<AdminOrder | null>(null);
  const [deleteOpen,  setDeleteOpen]  = useState(false);
  const [deleting,    setDeleting]    = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);

  function showToast(msg: string, type: "ok" | "err") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function handleAction(id: string, action: OrderAction) {
    setActing(id + action);
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ action }),
      });
      if (res.ok) showToast(ACTION_DONE[action], "ok");
      else {
        const data = await res.json().catch(() => ({}));
        showToast(data.error ?? "No se pudo actualizar el pedido", "err");
      }
      await mutate();
    } catch {
      showToast("Sin conexión. Intentá de nuevo.", "err");
    } finally {
      setActing(null);
    }
  }

  function openDelete(order: AdminOrder) {
    setDeleteOrder(order);
    setDeleteOpen(true);
  }

  async function handleDelete() {
    if (!deleteOrder) return;
    setDeleting(true);
    const res = await fetch(`/api/admin/orders/${deleteOrder.id}`, { method: "DELETE" });
    setDeleting(false);
    setDeleteOpen(false);

    if (res.ok) {
      showToast("Pedido eliminado", "ok");
      await mutate();
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data.error ?? "No se pudo eliminar", "err");
    }
    setDeleteOrder(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="label-tag text-muted-foreground text-[10px] mb-1">GESTIÓN</p>
        <h1 className="font-bebas text-5xl">PEDIDOS</h1>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 text-sm font-medium shadow-lg ${
          toast.type === "ok" ? "bg-valmont-success text-white" : "bg-valmont-error text-white"
        }`}>
          {toast.msg}
        </div>
      )}

      <div className="flex flex-col gap-4">
        {isLoading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="border border-border p-4">
              <div className="h-4 bg-muted animate-pulse w-48 mb-2" />
              <div className="h-4 bg-muted animate-pulse w-32" />
            </div>
          ))
        ) : orders?.length === 0 ? (
          <p className="text-muted-foreground text-sm py-8 text-center">No hay pedidos todavía.</p>
        ) : (
          orders?.map((order) => {
            const status = STATUS_LABEL[order.status] ?? { label: order.status, cls: "bg-muted text-muted-foreground" };
            const isPending = order.status === "pending_payment";
            const isDeletable = DELETABLE.includes(order.status);
            const items = order.items;

            return (
              <div key={order.id} className="border border-border p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-medium">{order.customer_name}</span>
                      <span className="text-muted-foreground text-sm">{order.customer_phone}</span>
                      <span className={`label-tag text-[10px] px-2 py-0.5 ${status.cls}`}>
                        {status.label}
                      </span>
                    </div>
                    <p className="text-muted-foreground text-xs">
                      #{order.id.slice(0, 8).toUpperCase()} ·{" "}
                      {new Date(order.created_at).toLocaleDateString("es-AR", {
                        day: "2-digit", month: "2-digit", year: "2-digit",
                        hour: "2-digit", minute: "2-digit",
                      })} · {order.payment_method}
                    </p>
                    <p className="text-muted-foreground text-xs mt-0.5">{order.customer_email}</p>
                    {order.customer_address && (
                      <p className="text-muted-foreground text-xs mt-0.5">
                        {order.customer_address.street}, {order.customer_address.city}, {order.customer_address.province} ({order.customer_address.zip})
                      </p>
                    )}
                  </div>
                  <p className="price-text text-lg shrink-0">{formatARS(order.total_amount)}</p>
                </div>

                <ul className="flex flex-col gap-2">
                  {items.map((item, i) => {
                    const hasColor = item.color && item.color !== "Único";
                    return (
                      <li key={i} className="flex items-center gap-3">
                        {item.image ? (
                          <button
                            type="button"
                            onClick={() => setLightbox(item.image!)}
                            className="shrink-0 border border-border hover:border-brand-green transition-colors"
                            title="Ver foto"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-12 w-12 object-cover"
                              loading="lazy"
                            />
                          </button>
                        ) : (
                          <div className="h-12 w-12 shrink-0 border border-border bg-muted" />
                        )}
                        <div className="text-sm min-w-0">
                          <a
                            href={`/producto/${item.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium hover:text-brand-green hover:underline"
                          >
                            {item.name}
                          </a>
                          <p className="text-muted-foreground text-xs mt-0.5">
                            Talle {item.size}
                            {hasColor && (
                              <>
                                {" · "}
                                <span className="text-foreground">{item.color}</span>
                              </>
                            )}
                            {" · "}×{item.qty} — {formatARS(item.price * item.qty)}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Cupón */}
                {order.coupon_code && (
                  <p className="text-xs text-brand-green label-tag">
                    🏷 {order.coupon_code}
                    {order.discount_amount ? ` (−${formatARS(order.discount_amount)})` : ""}
                  </p>
                )}

                {/* Envío y tracking */}
                {order.shipping_method && (
                  <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
                    <span className="label-tag">
                      {order.shipping_carrier_name ?? order.shipping_method}
                      {order.shipping_days_label ? ` · ${order.shipping_days_label}` : ""}
                      {order.shipping_cost ? ` · ${formatARS(order.shipping_cost)}` : ""}
                    </span>
                    {order.andreani_tracking_id ? (
                      <a
                        href={`https://www.andreani.com/#!/informacionEnvio/${order.andreani_tracking_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-green hover:underline label-tag"
                      >
                        TRACKING: {order.andreani_tracking_id}
                      </a>
                    ) : (
                      <span className="text-muted-foreground/60">Sin tracking aún</span>
                    )}
                  </div>
                )}

                {order.payment_proof_url && (
                  <a
                    href={order.payment_proof_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="label-tag self-start text-[11px] text-brand-green underline"
                  >
                    VER COMPROBANTE
                  </a>
                )}

                {(order.status === "payment_confirmed" || order.status === "shipped") && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {order.status === "payment_confirmed" && order.shipping_method !== "retiro_local" && (
                      <button
                        onClick={() => handleAction(order.id, "ship")}
                        disabled={!!acting}
                        className="label-tag text-[11px] px-5 py-2 bg-brand-green text-brand-cream hover:bg-green-mid transition-colors disabled:opacity-40"
                      >
                        {acting === order.id + "ship" ? "..." : "MARCAR ENVIADO"}
                      </button>
                    )}
                    <button
                      onClick={() => handleAction(order.id, "deliver")}
                      disabled={!!acting}
                      className="label-tag text-[11px] px-5 py-2 border border-brand-green text-brand-green hover:bg-brand-green/10 transition-colors disabled:opacity-40"
                    >
                      {acting === order.id + "deliver" ? "..." : "MARCAR ENTREGADO"}
                    </button>
                  </div>
                )}

                {(isPending || isDeletable) && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {isPending && (
                      <>
                        <button
                          onClick={() => handleAction(order.id, "confirm")}
                          disabled={!!acting}
                          className="label-tag text-[11px] px-5 py-2 bg-valmont-success text-white hover:opacity-90 transition-opacity disabled:opacity-40"
                        >
                          {acting === order.id + "confirm" ? "..." : "CONFIRMAR PAGO"}
                        </button>
                        <button
                          onClick={() => handleAction(order.id, "reject")}
                          disabled={!!acting}
                          className="label-tag text-[11px] px-5 py-2 border border-valmont-error text-valmont-error hover:bg-valmont-error/10 transition-colors disabled:opacity-40"
                        >
                          {acting === order.id + "reject" ? "..." : "RECHAZAR"}
                        </button>
                      </>
                    )}
                    {isDeletable && (
                      <button
                        onClick={() => openDelete(order)}
                        disabled={!!acting}
                        className="label-tag text-[11px] px-5 py-2 border border-valmont-error/50 text-valmont-error hover:bg-valmont-error/10 transition-colors disabled:opacity-40"
                      >
                        ELIMINAR PEDIDO
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="¿Eliminar pedido?"
        description={`El pedido #${deleteOrder?.id.slice(0, 8).toUpperCase()} de ${deleteOrder?.customer_name} será eliminado. Esta acción no se puede deshacer.`}
        onConfirm={handleDelete}
        loading={deleting}
      />

      {/* Lightbox de foto */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4 cursor-zoom-out"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightbox}
            alt="Producto"
            className="max-h-[90vh] max-w-[90vw] object-contain shadow-2xl"
          />
          <button
            onClick={() => setLightbox(null)}
            className="absolute top-4 right-4 text-white/80 hover:text-white text-3xl leading-none"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
