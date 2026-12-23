import { handleApiError, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dashboardAccess, dashboardRange, timeSeries } from "@/lib/dashboard";
import { ValidationError } from "@/lib/errors";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const access = dashboardAccess(user.permissions);
    let range;
    try { range = dashboardRange(new URL(request.url).searchParams); } catch (error) { throw new ValidationError((error as Error).message); }
    const time = { gte: range.start, lt: range.end };
    const kitchenStatuses = ["SENT", "RECEIVED", "PREPARING", "PARTIALLY_READY"] as const;
    const [sales, tables, kitchen, completed, orders, waiting, ingredients, top] = await Promise.all([
      access.sales ? db.sale.findMany({ where: { createdAt: time, cancelledAt: null }, select: { total: true, createdAt: true } }) : [],
      access.tables ? db.restaurantTable.groupBy({ by: ["status"], where: { active: true }, _count: true }) : [],
      access.kitchen ? db.order.findMany({ where: { status: { in: [...kitchenStatuses, "READY"] } }, select: { status: true, sentAt: true } }) : [],
      access.kitchen ? db.order.findMany({ where: { readyAt: time, sentAt: { not: null } }, select: { readyAt: true, sentAt: true } }) : [],
      access.orders ? db.order.findMany({ where: { openedAt: time, ...(!access.cash && !access.kitchen && !access.sales ? { waiterId: user.id } : {}) }, select: { id: true, number: true, status: true, openedAt: true, table: { select: { number: true } } }, orderBy: { openedAt: "desc" } }) : [],
      access.cash ? db.order.count({ where: { status: "PENDING_PAYMENT" } }) : 0,
      access.inventory ? db.ingredient.findMany({ where: { active: true, minStock: { not: null } }, select: { stock: true, minStock: true, name: true } }) : [],
      access.sales ? db.orderItem.groupBy({ by: ["productName"], where: { order: { sale: { is: { createdAt: time, cancelledAt: null } } } }, _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }) : []
    ]);
    const total = sales.reduce((sum, sale) => sum + sale.total.toNumber(), 0);
    const preparing = kitchen.filter(order => order.status !== "READY");
    const durations = completed.flatMap(order => order.readyAt && order.sentAt ? [Math.max(0, (order.readyAt.getTime() - order.sentAt.getTime()) / 60_000)] : []);
    const free = tables.find(row => row.status === "FREE")?._count ?? 0;
    const tableTotal = tables.reduce((sum, row) => sum + row._count, 0);
    const low = ingredients.filter(item => item.minStock && item.stock.lte(item.minStock));
    const statusCounts = Object.entries(orders.reduce<Record<string, number>>((counts, order) => { counts[order.status] = (counts[order.status] ?? 0) + 1; return counts; }, {}));
    return ok({
      name: user.firstName, access, range: { from: range.from, to: range.to },
      sales: access.sales ? { total, count: sales.length, average: sales.length ? total / sales.length : 0, series: timeSeries(range.start, range.end, sales.map(sale => ({ date: sale.createdAt, value: sale.total.toNumber() }))), top: top.map(item => ({ label: item.productName, value: item._sum.quantity ?? 0 })) } : null,
      tables: access.tables ? { free, total: tableTotal, statuses: tables.map(row => ({ label: row.status, value: row._count })) } : null,
      kitchen: access.kitchen ? { pending: preparing.length, ready: kitchen.length - preparing.length, delayed: preparing.filter(order => order.sentAt && Date.now() - order.sentAt.getTime() > 20 * 60_000).length, completed: durations.length, average: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null } : null,
      orders: access.orders ? { count: orders.length, recent: orders.slice(0, 6), statuses: statusCounts.map(([label, value]) => ({ label, value })), series: timeSeries(range.start, range.end, orders.map(order => ({ date: order.openedAt, value: 1 }))) } : null,
      cash: access.cash ? { waiting } : null,
      inventory: access.inventory ? { count: low.length, names: low.slice(0, 6).map(item => item.name) } : null
    });
  } catch (error) { return handleApiError(error); }
}
