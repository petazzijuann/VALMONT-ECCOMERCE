import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma/client";
import { crearOrdenEnvio } from "@/lib/andreani/client";
import type { OrderItem, CustomerAddress } from "@/types";
import { invalidateCatalog } from "@/lib/catalog";
import { applyDelta, type StockState } from "@/lib/orders/stock-ops";

export type Tx = Prisma.TransactionClient;

export const TX_OPTIONS = { maxWait: 10_000, timeout: 15_000 };

/**
 * Bloquea los productos hasta el fin de la transacción: dos compras (o una
 * compra y una cancelación) del mismo producto se procesan de a una y no
 * pueden vender la misma última unidad.
 */
export async function lockProducts(tx: Tx, ids: string[]): Promise<void> {
  const unique = [...new Set(ids)].sort();
  if (unique.length === 0) return;
  await tx.$queryRaw`SELECT id FROM products WHERE id IN (${Prisma.join(unique)}) ORDER BY id FOR UPDATE`;
}

/** Descuenta (sign = -1) o devuelve (sign = 1) el stock de los ítems. */
export async function moveStock(tx: Tx, items: Pick<OrderItem, "product_id" | "size" | "color" | "qty">[], sign: 1 | -1) {
  const ids = [...new Set(items.map((i) => i.product_id))];
  const rows = await tx.product.findMany({
    where:  { id: { in: ids } },
    select: { id: true, stock: true, color_variants: true },
  });
  for (const row of rows) {
    let state = { stock: row.stock ?? {}, color_variants: row.color_variants ?? [] } as unknown as StockState;
    for (const item of items) {
      if (item.product_id === row.id) state = applyDelta(state, item.size, item.color, sign * item.qty);
    }
    await tx.product.update({
      where: { id: row.id },
      data:  { stock: state.stock, color_variants: state.color_variants as unknown as object[] },
    });
  }
}

/**
 * Confirma el pago: pasa el pedido a "payment_confirmed" y registra las
 * ventas, todo junto o nada. Devuelve false si el pedido no estaba pendiente
 * (ya confirmado, cancelado o inexistente), así los webhooks reintentados y
 * los dobles clics no generan ventas repetidas.
 */
export async function fulfillOrder(orderId: string, paymentMethod: string): Promise<boolean> {
  const order = await prisma.$transaction(async (tx) => {
    const claim = await tx.order.updateMany({
      where: { id: orderId, status: "pending_payment" },
      data:  { status: "payment_confirmed" },
    });
    if (claim.count === 0) return null;

    const o = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
    const items = o.items as unknown as OrderItem[];

    // Si se usó un cupón, el descuento se reparte entre los ítems para que
    // Ventas y el Dashboard reflejen lo realmente cobrado.
    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const discount = Number(o.discount_amount ?? 0);
    const factor   = subtotal > 0 ? (subtotal - discount) / subtotal : 1;

    const costs = new Map(
      (await tx.product.findMany({
        where:  { id: { in: items.map((i) => i.product_id) } },
        select: { id: true, price_cost: true },
      })).map((p) => [p.id, p.price_cost])
    );

    await tx.sale.createMany({
      data: items.flatMap((item) => {
        const cost = costs.get(item.product_id);
        if (cost === undefined) return [];
        return [{
          product_id:     item.product_id,
          product_name:   item.name,
          size:           item.size,
          color:          item.color ?? null,
          quantity:       item.qty,
          sale_price:     Math.round(item.price * factor * 100) / 100,
          cost_price:     cost,
          channel:        "online",
          payment_method: paymentMethod,
          order_id:       orderId,
        }];
      }),
    });
    return o;
  }, TX_OPTIONS);

  if (!order) return false;

  // Crear orden en Andreani automáticamente al confirmar el pago
  if (order.shipping_method === "andreani_standard" || order.shipping_method === "andreani_express") {
    try {
      const items  = order.items as unknown as OrderItem[];
      const result = await crearOrdenEnvio({
        orderId:         order.id,
        customerName:    order.customer_name,
        customerAddress: order.customer_address as unknown as CustomerAddress,
        shippingMethod:  order.shipping_method,
        totalAmount:     Number(order.total_amount),
        items:           items.map((i) => ({ name: i.name, qty: i.qty })),
      });
      await prisma.order.update({
        where: { id: orderId },
        data:  { andreani_tracking_id: result.trackingId, andreani_order_id: result.andreaniOrderId },
      });
    } catch (err) {
      // Si Andreani falla, el pedido igual queda confirmado
      console.error("Andreani crear orden error:", err);
    }
  }
  return true;
}

/**
 * Cancela un pedido pendiente y devuelve su stock y el uso del cupón.
 * Devuelve false si no estaba pendiente: antes, un doble clic en "Rechazar"
 * devolvía el stock dos veces.
 */
export async function cancelOrder(orderId: string): Promise<boolean> {
  const cancelled = await prisma.$transaction(async (tx) => {
    const claim = await tx.order.updateMany({
      where: { id: orderId, status: "pending_payment" },
      data:  { status: "cancelled" },
    });
    if (claim.count === 0) return false;

    const order = await tx.order.findUniqueOrThrow({
      where:  { id: orderId },
      select: { items: true, coupon_code: true },
    });
    const items = order.items as unknown as OrderItem[];
    await lockProducts(tx, items.map((i) => i.product_id));
    await moveStock(tx, items, 1);

    if (order.coupon_code) {
      await tx.coupon.updateMany({
        where: { code: order.coupon_code, used_count: { gt: 0 } },
        data:  { stock: { increment: 1 }, used_count: { decrement: 1 } },
      });
    }
    return true;
  }, TX_OPTIONS);

  if (cancelled) invalidateCatalog();
  return cancelled;
}
