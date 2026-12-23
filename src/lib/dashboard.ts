import type { PermissionCode } from "./permissions";

const DAY = 86_400_000;
export const limaDate = (date: Date) => new Date(date.getTime() - 5 * 3_600_000).toISOString().slice(0, 10);
const midnight = (date: string) => new Date(date + "T00:00:00-05:00");

export function dashboardRange(params: URLSearchParams, now = new Date()) {
  const today = limaDate(now);
  const range = params.get("range") ?? "today";
  const days = { today: 1, week: 7, month: 30, year: 365 } as Record<string, number>;
  let start = midnight(today);
  let end = new Date(start.getTime() + DAY);
  if (range === "custom") {
    const from = params.get("from") ?? "";
    const to = params.get("to") ?? "";
    const valid = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(midnight(value).getTime()) && limaDate(midnight(value)) === value;
    if (!valid(from) || !valid(to) || from > to || to > today) throw new Error("Selecciona fechas válidas, hasta hoy.");
    start = midnight(from);
    end = new Date(midnight(to).getTime() + DAY);
    if (end.getTime() - start.getTime() > 366 * DAY) throw new Error("Selecciona un máximo de 366 días.");
  } else {
    if (!Object.hasOwn(days, range)) throw new Error("Periodo no válido.");
    start = new Date(start.getTime() - (days[range] - 1) * DAY);
  }
  return { start, end, from: limaDate(start), to: limaDate(new Date(end.getTime() - DAY)) };
}

export function dashboardAccess(permissions: readonly PermissionCode[]) {
  return {
    sales: permissions.includes("sales.view"),
    tables: permissions.includes("tables.view"),
    kitchen: permissions.includes("kitchen.view"),
    orders: permissions.includes("orders.view"),
    cash: permissions.includes("cash.view"),
    inventory: permissions.includes("inventory.view")
  };
}

export function timeSeries(start: Date, end: Date, rows: Array<{ date: Date; value: number }>) {
  const days = Math.ceil((end.getTime() - start.getTime()) / DAY);
  const step = days === 1 ? 3_600_000 : days > 31 ? 7 * DAY : DAY;
  const count = Math.ceil((end.getTime() - start.getTime()) / step);
  const cells = Array.from({ length: count }, (_, index) => {
    const date = new Date(start.getTime() + index * step);
    return { label: new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", ...(days === 1 ? { hour: "2-digit", hourCycle: "h23" } : { day: "2-digit", month: "short" }) }).format(date), value: 0 };
  });
  for (const row of rows) {
    const index = Math.floor((row.date.getTime() - start.getTime()) / step);
    if (index >= 0 && index < cells.length) cells[index].value += row.value;
  }
  return cells;
}
