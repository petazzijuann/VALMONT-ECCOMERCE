import { prisma } from "@/lib/prisma/client";
import { crearOrdenEnvio } from "@/lib/andreani/client";
import type { OrderItem, StockMap, CustomerAddress, ColorVariant } from "@/types";
import { invalidateCatalog } from "@/lib/catalog";

// En productos de un solo color la variante "Único" guarda una copia del
// stock: se mantiene igual a `stock` para que no quede desactualizada.
function syncSingleColor(variants: ColorVariant[], stock: StockMap): object[] {
  return (variants ?? []).map((v) => (v.name === "Único" ? { ...v, stock: { ...stock } } : v));
}

export async function reserveStock(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return;
  const items = order.items as unknown as OrderItem[];
  for (const item of items) {
    const product = await prisma.product.findUnique({
      where: { id: item.product_id },
      select: { stock: true, color_variants: true },
    });
    if (!product) continue;

    const colorVariants = product.color_variants as unknown as ColorVariant[];
    const isMultiColor = colorVariants.length > 0 && colorVariants[0].name !== "Único";

    if (isMultiColor && item.color) {
      const idx = colorVariants.findIndex(v => v.name === item.color);
      if (idx === -1) continue;
      const currentQty = colorVariants[idx].stock[item.size] ?? 0;
      const updatedVariants = colorVariants.map((v, i) =>
        i === idx
          ? { ...v, stock: { ...v.stock, [item.size]: Math.max(0, currentQty - item.qty) } }
          : v
      );
      const updatedStock = idx === 0
        ? updatedVariants[0].stock
        : (product.stock as StockMap);
      await prisma.product.update({
        where: { id: item.product_id },
        data: { stock: updatedStock, color_variants: updatedVariants as object[] },
      });
    } else {
      const stock = product.stock as StockMap;
      stock[item.size] = Math.max(0, (stock[item.size] ?? 0) - item.qty);
      await prisma.product.update({
        where: { id: item.product_id },
        data: { stock, color_variants: syncSingleColor(colorVariants, stock) },
      });
    }
  }
  invalidateCatalog();
}

export async function fulfillOrder(orderId: string, paymentMethod: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.status === "payment_confirmed") return;

  // Reclamo atómico del pedido: evita que webhooks reintentados o llamadas
  // concurrentes generen ventas duplicadas. Solo el primero que cambie el
  // estado continúa; el resto sale temprano.
  const claim = await prisma.order.updateMany({
    where: { id: orderId, status: { not: "payment_confirmed" } },
    data:  { status: "payment_confirmed" },
  });
  if (claim.count === 0) return;

  const items = order.items as unknown as OrderItem[];

  // Si el pedido usó un cupón de descuento, repartirlo proporcionalmente
  // entre los ítems para que el precio de venta refleje lo realmente cobrado
  // (así Ventas y Dashboard cuentan el descuento, no solo el pedido).
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discount = Number(order.discount_amount ?? 0);
  const factor   = subtotal > 0 ? (subtotal - discount) / subtotal : 1;

  for (const item of items) {
    const product = await prisma.product.findUnique({
      where: { id: item.product_id },
      select: { price_cost: true },
    });
    if (!product) continue;

    const unitSalePrice = Math.round(item.price * factor * 100) / 100;

    await prisma.sale.create({
      data: {
        product_id:     item.product_id,
        product_name:   item.name,
        size:           item.size,
        color:          item.color ?? null,
        quantity:       item.qty,
        sale_price:     unitSalePrice,
        cost_price:     product.price_cost,
        channel:        "online",
        payment_method: paymentMethod,
        order_id:       orderId,
      },
    });
  }

  // El estado ya se marcó como "payment_confirmed" en el reclamo atómico.

  // Crear orden en Andreani automáticamente al confirmar el pago
  const isAndreani =
    order.shipping_method === "andreani_standard" ||
    order.shipping_method === "andreani_express";

  if (isAndreani) {
    try {
      const address = order.customer_address as unknown as CustomerAddress;
      const result  = await crearOrdenEnvio({
        orderId:         order.id,
        customerName:    order.customer_name,
        customerAddress: address,
        shippingMethod:  order.shipping_method!,
        totalAmount:     Number(order.total_amount),
        items:           items.map((i) => ({ name: i.name, qty: i.qty })),
      });

      await prisma.order.update({
        where: { id: orderId },
        data: {
          andreani_tracking_id: result.trackingId,
          andreani_order_id:    result.andreaniOrderId,
        },
      });
    } catch (err) {
      // Si Andreani falla, el pedido igual queda confirmado
      console.error("Andreani crear orden error:", err);
    }
  }
}

export async function releaseStock(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return;
  const items = order.items as unknown as OrderItem[];
  for (const item of items) {
    const product = await prisma.product.findUnique({
      where: { id: item.product_id },
      select: { stock: true, color_variants: true },
    });
    if (!product) continue;

    const colorVariants = product.color_variants as unknown as ColorVariant[];
    const isMultiColor = colorVariants.length > 0 && colorVariants[0].name !== "Único";

    if (isMultiColor && item.color) {
      const idx = colorVariants.findIndex(v => v.name === item.color);
      if (idx === -1) continue;
      const currentQty = colorVariants[idx].stock[item.size] ?? 0;
      const updatedVariants = colorVariants.map((v, i) =>
        i === idx
          ? { ...v, stock: { ...v.stock, [item.size]: currentQty + item.qty } }
          : v
      );
      const updatedStock = idx === 0
        ? updatedVariants[0].stock
        : (product.stock as StockMap);
      await prisma.product.update({
        where: { id: item.product_id },
        data: { stock: updatedStock, color_variants: updatedVariants as object[] },
      });
    } else {
      const stock = product.stock as StockMap;
      stock[item.size] = (stock[item.size] ?? 0) + item.qty;
      await prisma.product.update({
        where: { id: item.product_id },
        data: { stock, color_variants: syncSingleColor(colorVariants, stock) },
      });
    }
  }
  await prisma.order.update({ where: { id: orderId }, data: { status: "cancelled" } });
  invalidateCatalog();
}
