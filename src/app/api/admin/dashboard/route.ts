import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { arDay, arMidnight, periodStartDay } from "@/lib/dates";
import { isMultiColor, productUnits } from "@/lib/stock";
import type { DashboardMetrics, StockMap, ColorVariant } from "@/types";

export async function GET(request: NextRequest) {
  const rawPeriod = request.nextUrl.searchParams.get("period") ?? "month";
  const period = (["today", "week", "month", "all"].includes(rawPeriod)
    ? rawPeriod
    : "month") as DashboardMetrics["period"];

  const sinceDay = period === "all" ? undefined : periodStartDay(period);
  const since    = sinceDay ? arMidnight(sinceDay) : undefined;

  const [sales, products, expenses] = await Promise.all([
    prisma.sale.findMany({
      where: since ? { created_at: { gte: since } } : {},
      orderBy: { created_at: "asc" },
    }),
    prisma.product.findMany({
      select: { name: true, stock: true, color_variants: true, price_sale: true, price_cost: true },
    }),
    prisma.expense.findMany({
      // La fecha del gasto se guarda como día (medianoche UTC), no como instante.
      where: sinceDay ? { date: { gte: new Date(`${sinceDay}T00:00:00Z`) } } : {},
    }),
  ]);

  const revenue        = sales.reduce((s, v) => s + Number(v.sale_price) * v.quantity, 0);
  const cogs           = sales.reduce((s, v) => s + Number(v.cost_price) * v.quantity, 0);
  const profit         = revenue - cogs;
  const expenses_total = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const net_profit     = profit - expenses_total;
  const margin_avg     = revenue > 0 ? Math.round(((revenue - cogs) / revenue) * 100) : 0;

  // Top products by units sold
  const pMap: Record<string, { units: number; rev: number; cost: number }> = {};
  for (const s of sales) {
    const r = Number(s.sale_price) * s.quantity;
    const c = Number(s.cost_price) * s.quantity;
    if (!pMap[s.product_name]) pMap[s.product_name] = { units: 0, rev: 0, cost: 0 };
    pMap[s.product_name].units += s.quantity;
    pMap[s.product_name].rev  += r;
    pMap[s.product_name].cost += c;
  }
  const top_products = Object.entries(pMap)
    .sort((a, b) => b[1].units - a[1].units)
    .slice(0, 5)
    .map(([name, d]) => ({
      name,
      units_sold:   d.units,
      profit_total: d.rev - d.cost,
      margin:       d.rev > 0 ? Math.round(((d.rev - d.cost) / d.rev) * 100) : 0,
    }));

  // Low stock: any size ≤ 3 (across all color variants)
  const low_stock = products
    .filter((p) => {
      const variants = p.color_variants as ColorVariant[] | null;
      if (variants && isMultiColor(variants)) {
        return variants.some((v) => Object.values(v.stock).some((q) => q <= 3));
      }
      return Object.values(p.stock as StockMap).some((q) => q <= 3);
    })
    .map((p) => ({
      name:        p.name,
      stock:       p.stock as StockMap,
      total_units: productUnits(p),
    }));

  // Stock values
  const stock_value_cost = products.reduce((acc, p) => acc + productUnits(p) * Number(p.price_cost), 0);
  const stock_value_sale = products.reduce((acc, p) => acc + productUnits(p) * Number(p.price_sale), 0);

  // Sales by day
  const dayMap: Record<string, { revenue: number; profit: number }> = {};
  for (const s of sales) {
    const key = arDay(s.created_at);
    if (!dayMap[key]) dayMap[key] = { revenue: 0, profit: 0 };
    const r = Number(s.sale_price) * s.quantity;
    const c = Number(s.cost_price) * s.quantity;
    dayMap[key].revenue += r;
    dayMap[key].profit  += r - c;
  }
  const sales_by_day = Object.entries(dayMap).map(([date, v]) => ({ date, ...v }));

  return NextResponse.json({
    period,
    revenue,
    cogs,
    profit,
    expenses_total,
    net_profit,
    margin_avg,
    sales_count: sales.length,
    stock_value_cost,
    stock_value_sale,
    top_products,
    low_stock,
    sales_by_day,
  } satisfies DashboardMetrics);
}
