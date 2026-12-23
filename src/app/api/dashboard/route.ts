import { handleApiError, ok } from "@/lib/api";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(request: Request) {
  try {
    await requirePermission("dashboard.view");
    const range = new URL(request.url).searchParams.get("range");
    const today = new Date(Date.now() - 5 * 60 * 60_000).toISOString().slice(0, 10);
    const start = new Date(today + "T00:00:00-05:00");
    if (range === "week") start.setUTCDate(start.getUTCDate() - 6);
    if (range === "month") start.setUTCDate(start.getUTCDate() - 29);
    if (range === "year") start.setUTCDate(start.getUTCDate() - 364);
    const [tables, activeOrders, sales, topProducts, recentOrders, ingredientRows] = await Promise.all([
      db.restaurantTable.groupBy({ by: ["status"], where: { active: true }, _count: true }),
      db.order.findMany({ where: { status: { in: ["SENT", "RECEIVED", "PREPARING", "PARTIALLY_READY", "READY", "DELIVERED", "PENDING_PAYMENT"] } }, select: { id: true, status: true, sentAt: true } }),
      db.sale.aggregate({ where: { createdAt: { gte: start }, cancelledAt: null }, _sum: { total: true }, _count: true, _avg: { total: true } }),
      db.orderItem.groupBy({ by: ["productName"], where: { order: { paidAt: { gte: start } } }, _sum: { quantity: true, total: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
      db.order.findMany({ where: { openedAt: { gte: start } }, select: { id: true, number: true, status: true, total: true, openedAt: true, table: { select: { number: true } }, waiter: { select: { firstName: true } } }, orderBy: { openedAt: "desc" }, take: 6 }),
      db.ingredient.findMany({ where: { active: true, minStock: { not: null } }, select: { stock: true, minStock: true } })
    ]);
    const now = Date.now();
    const delayed = activeOrders.filter(order => ["SENT", "RECEIVED", "PREPARING", "PARTIALLY_READY"].includes(order.status) && order.sentAt && now - order.sentAt.getTime() > 20 * 60_000).length;
    const occupied = tables.filter(row => row.status !== "FREE").reduce((sum, row) => sum + row._count, 0);
    const free = tables.find(row => row.status === "FREE")?._count ?? 0;
    return ok({
      sales: sales._sum.total?.toNumber() ?? 0, orders: sales._count, averageTicket: sales._avg.total?.toNumber() ?? 0,
      occupied, free, kitchen: activeOrders.filter(order => ["SENT", "RECEIVED", "PREPARING", "PARTIALLY_READY"].includes(order.status)).length,
      delayed, waitingPayment: activeOrders.filter(order => order.status === "PENDING_PAYMENT").length, lowStock: ingredientRows.filter(item => item.minStock && item.stock.lte(item.minStock)).length, topProducts, recentOrders
    });
  } catch (error) { return handleApiError(error); }
}
