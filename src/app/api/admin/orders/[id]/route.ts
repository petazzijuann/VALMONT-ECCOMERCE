import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { cancelOrder, fulfillOrder } from "@/lib/orders/fulfill";

const schema = z.object({
  action: z.enum(["confirm", "reject", "ship", "deliver"]),
});

/** Pasa de un estado a otro solo si el pedido está en el estado esperado. */
async function advance(id: string, from: string[], to: string): Promise<boolean> {
  const res = await prisma.order.updateMany({
    where: { id, status: { in: from } },
    data:  { status: to },
  });
  return res.count > 0;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
  }

  let ok: boolean;
  switch (parsed.data.action) {
    case "confirm": ok = await fulfillOrder(id, "transfer"); break;
    case "reject":  ok = await cancelOrder(id); break;
    case "ship":    ok = await advance(id, ["payment_confirmed"], "shipped"); break;
    case "deliver": ok = await advance(id, ["payment_confirmed", "shipped"], "delivered"); break;
  }

  if (!ok) {
    return NextResponse.json(
      { error: "El pedido ya cambió de estado. Actualizá la página." },
      { status: 409 }
    );
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Si estaba pendiente, primero se cancela (devuelve el stock una sola vez).
  await cancelOrder(id);

  const res = await prisma.order.deleteMany({ where: { id, status: "cancelled" } });
  if (res.count > 0) return NextResponse.json({ ok: true });

  const exists = await prisma.order.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json(
    { error: "Solo se pueden eliminar pedidos pendientes o cancelados" },
    { status: 409 }
  );
}
