import { describe, expect, it } from "vitest";
import { dashboardAccess, dashboardRange, timeSeries } from "../src/lib/dashboard";
import { matchesSearch } from "../src/lib/search";

const now = new Date("2026-12-22T03:00:00Z");
describe("dashboard periods in Lima", () => {
  it("uses the local day even before UTC midnight", () => {
    const range = dashboardRange(new URLSearchParams("range=today"), now);
    expect(range.from).toBe("2026-12-21");
    expect(range.start.toISOString()).toBe("2026-12-21T05:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-12-22T05:00:00.000Z");
  });
  it("rejects invalid, inverted, future and excessive ranges", () => {
    for (const query of ["range=wat", "range=custom&from=2026-02-30&to=2026-03-01", "range=custom&from=2026-12-20&to=2026-12-24", "range=custom&from=2026-12-21&to=2026-12-20", "range=custom&from=2024-01-01&to=2026-01-01"]) expect(() => dashboardRange(new URLSearchParams(query), now)).toThrow();
  });
  it("buckets the selected period and excludes its end", () => {
    const { start, end } = dashboardRange(new URLSearchParams("range=today"), now);
    const series = timeSeries(start, end, [{ date: start, value: 2 }, { date: new Date(start.getTime() + 3600000), value: 3 }, { date: end, value: 9 }]);
    expect(series).toHaveLength(24);
    expect(series.slice(0, 2).map(cell => cell.value)).toEqual([2, 3]);
    expect(series.reduce((sum, cell) => sum + cell.value, 0)).toBe(5);
  });
  it("never enables financial or inventory metrics for kitchen or waiters by default", () => {
    expect(dashboardAccess(["kitchen.view", "orders.view"])).toEqual({ sales: false, tables: false, kitchen: true, orders: true, cash: false, inventory: false });
    expect(dashboardAccess(["tables.view", "orders.view"]).sales).toBe(false);
    expect(dashboardAccess(["sales.view"]).sales).toBe(true);
  });
});
describe("immediate client search", () => {
  it("ignores accents and matches words across fields", () => {
    expect(matchesSearch("arroz mariscos", "Arroz con maríscos", "Carta")).toBe(true);
    expect(matchesSearch("perez ana", "Ana", "Pérez")).toBe(true);
    expect(matchesSearch("ceviche pollo", "Ceviche mixto")).toBe(false);
    expect(matchesSearch("  ", "Any")).toBe(true);
  });
});
