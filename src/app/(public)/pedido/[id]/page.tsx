import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma/client";
import { INSTAGRAM } from "@/lib/site";
import OrderView from "@/components/pedido/OrderView";
import type { ColorVariant, CustomerAddress, OrderItem } from "@/types";

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false, follow: false } };

export default async function PedidoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) notFound();

  const items = order.items as unknown as OrderItem[];
  const products = await prisma.product.findMany({
    where:  { id: { in: items.map((i) => i.product_id) } },
    select: { id: true, images: true, color_variants: true },
  });
  const imageOf = (item: OrderItem) => {
    const p = products.find((x) => x.id === item.product_id);
    const variant = (p?.color_variants as unknown as ColorVariant[] | undefined)?.find((v) => v.name === item.color);
    return variant?.images?.[0] ?? p?.images[0] ?? null;
  };

  return (
    <OrderView
      order={{
        id:              order.id,
        status:          order.status,
        payment_method:  order.payment_method,
        customer_name:   order.customer_name,
        customer_phone:  order.customer_phone,
        address:         order.customer_address as unknown as CustomerAddress,
        items:           items.map((i) => ({ ...i, image: imageOf(i) })),
        total:           Number(order.total_amount),
        discount:        Number(order.discount_amount ?? 0),
        coupon_code:     order.coupon_code,
        shipping_method: order.shipping_method,
        shipping_label:  order.shipping_carrier_name,
        shipping_days:   order.shipping_days_label,
        shippingCost:    Number(order.shipping_cost ?? 0),
        hasProof:        !!order.payment_proof_url,
      }}
      bank={{
        alias:  process.env.ALIAS_CBU ?? "—",
        cbu:    process.env.CBU ?? "—",
        holder: process.env.TITULAR_CUENTA ?? "—",
      }}
      phone={process.env.CONTACT_PHONE}
      instagram={INSTAGRAM}
    />
  );
}
