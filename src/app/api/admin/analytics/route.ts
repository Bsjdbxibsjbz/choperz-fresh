import { connection, NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireStaffPermissions } from "@/lib/authorization";

const querySchema = z.object({
  range: z.enum(["7d", "30d"]).default("7d"),
});

export async function GET(request: Request) {
  await connection();

  const access = await requireStaffPermissions([]);
  if (!access.authorized) {
    return NextResponse.json({ error: access.message }, { status: access.status });
  }

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({ range: url.searchParams.get("range") ?? "7d" });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid analytics range." }, { status: 400 });
  }

  const canOrders = access.permissions.includes("orders.read");
  const canInventory = access.permissions.includes("inventory.read");
  const days = parsed.data.range === "30d" ? 30 : 7;
  const now = new Date();
  const periodStart = new Date(now);
  periodStart.setUTCHours(0, 0, 0, 0);
  periodStart.setUTCDate(periodStart.getUTCDate() - (days - 1));
  const previousStart = new Date(periodStart);
  previousStart.setUTCDate(previousStart.getUTCDate() - days);
  const orderScope = access.roleName === "OUTLET_MANAGER"
    ? { outletId: access.outletId ?? "__unassigned__" }
    : {};

  try {
    const [allOrderCount, openOrderCount, allPaidRevenue, currentOrders, previousOrders, statusGroups, lowStockCount, lowStockItems] = await Promise.all([
      canOrders ? prisma.order.count({ where: orderScope }) : Promise.resolve(null),
      canOrders ? prisma.order.count({
        where: { ...orderScope, status: { notIn: ["delivered", "cancelled"] } },
      }) : Promise.resolve(null),
      canOrders ? prisma.order.aggregate({
        where: { ...orderScope, paymentStatus: "PAID" },
        _sum: { totalPaise: true },
      }) : Promise.resolve(null),
      canOrders ? prisma.order.findMany({
        where: { ...orderScope, createdAt: { gte: periodStart, lte: now } },
        select: { createdAt: true, totalPaise: true, paymentStatus: true, status: true },
        orderBy: { createdAt: "asc" },
      }) : Promise.resolve([]),
      canOrders ? prisma.order.aggregate({
        where: { ...orderScope, createdAt: { gte: previousStart, lt: periodStart }, paymentStatus: "PAID" },
        _sum: { totalPaise: true },
        _count: { _all: true },
      }) : Promise.resolve(null),
      canOrders ? prisma.order.groupBy({
        by: ["status"],
        where: orderScope,
        _count: { _all: true },
      }) : Promise.resolve([]),
      canInventory ? prisma.inventory.count({
        where: {
          onHandGrams: { lte: 1000 },
          ...(access.roleName === "OUTLET_MANAGER" ? { outletId: access.outletId ?? "__unassigned__" } : {}),
          outlet: { isActive: true },
          product: { isActive: true, isPlaceholder: false, deletedAt: null },
        },
      }) : Promise.resolve(null),
      canInventory ? prisma.inventory.findMany({
        where: {
          onHandGrams: { lte: 1000 },
          ...(access.roleName === "OUTLET_MANAGER" ? { outletId: access.outletId ?? "__unassigned__" } : {}),
          outlet: { isActive: true },
          product: { isActive: true, isPlaceholder: false, deletedAt: null },
        },
        orderBy: { onHandGrams: "asc" },
        take: 5,
        select: {
          id: true,
          onHandGrams: true,
          product: { select: { name: true } },
          outlet: { select: { name: true } },
        },
      }) : Promise.resolve([]),
    ]);

    const daily = Array.from({ length: days }, (_, index) => {
      const date = new Date(periodStart);
      date.setUTCDate(periodStart.getUTCDate() + index);
      return {
        date: date.toISOString().slice(0, 10),
        label: date.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }),
        orderCount: 0,
        orderValuePaise: 0,
        paidRevenuePaise: 0,
      };
    });
    for (const order of currentOrders) {
      const day = daily.find((item) => item.date === order.createdAt.toISOString().slice(0, 10));
      if (!day) continue;
      day.orderCount += 1;
      day.orderValuePaise += order.totalPaise;
      if (order.paymentStatus === "PAID") day.paidRevenuePaise += order.totalPaise;
    }

    const currentPaidRevenue = daily.reduce((sum, day) => sum + day.paidRevenuePaise, 0);
    const previousPaidRevenue = previousOrders?._sum.totalPaise ?? 0;
    const revenueChangePercent = previousPaidRevenue > 0
      ? Math.round(((currentPaidRevenue - previousPaidRevenue) / previousPaidRevenue) * 100)
      : null;

    return NextResponse.json({
      range: parsed.data.range,
      permissions: { orders: canOrders, inventory: canInventory },
      orders: canOrders ? {
        total: allOrderCount ?? 0,
        open: openOrderCount ?? 0,
        periodCount: currentOrders.length,
        paidRevenueAllTimePaise: allPaidRevenue?._sum.totalPaise ?? 0,
        paidRevenuePeriodPaise: currentPaidRevenue,
        previousPeriodPaidRevenuePaise: previousPaidRevenue,
        revenueChangePercent,
        daily,
        byStatus: statusGroups.map((item) => ({ status: item.status, count: item._count._all })),
      } : null,
      inventory: canInventory ? {
        lowStockCount: lowStockCount ?? 0,
        lowStockItems: lowStockItems.map((item) => ({
          id: item.id,
          productName: item.product.name,
          outletName: item.outlet.name,
          onHandGrams: item.onHandGrams,
        })),
      } : null,
      generatedAt: now.toISOString(),
    });
  } catch (error) {
    console.error("Admin analytics request failed:", error);
    return NextResponse.json({ error: "Unable to load analytics." }, { status: 500 });
  }
}
