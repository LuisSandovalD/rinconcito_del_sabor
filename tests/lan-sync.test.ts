import { describe, expect, it } from "vitest";
import { hashes, planMerge, tables, type Snapshot } from "../src/lib/lan-sync/merge";

const row = (value: string) => ({ hash: value, json: JSON.stringify({ value }) });
const data = (rows: Record<string, ReturnType<typeof row>> = {}): Snapshot => ({ Product: rows });
describe("sincronización de tres vías LAN / nube", () => {
  it("importa la nube sin reescribirla", () => {
    const result = planMerge({}, data(), data({ a: row("a") }));
    expect(result.toLocal).toEqual([{ table: "Product", key: "a", row: row("a") }]);
    expect(result.toCloud).toEqual([]);
  });
  it("combina actualizaciones independientes en ambos sentidos", () => {
    const base = hashes(data({ a: row("a"), b: row("b") }));
    const result = planMerge(base, data({ a: row("local"), b: row("b") }), data({ a: row("a"), b: row("cloud") }));
    expect(result.toCloud.map(change => change.key)).toEqual(["a"]);
    expect(result.toLocal.map(change => change.key)).toEqual(["b"]);
    expect(result.conflicts).toEqual([]);
  });
  it("mantiene cambios incompatibles y detecta bajas concurrentes", () => {
    const base = hashes(data({ a: row("a"), b: row("b") }));
    const result = planMerge(base, data({ a: row("local") }), data({ a: row("cloud"), b: row("changed") }));
    expect(result.conflicts.map(conflict => conflict.key)).toEqual(["a", "b"]);
  });
  it("propaga una baja cuando la otra copia no cambió", () => {
    expect(planMerge(hashes(data({ a: row("a") })), data(), data({ a: row("a") })).toCloud).toEqual([{ table: "Product", key: "a", row: undefined }]);
  });
  it("reconoce una confirmación ya aplicada después de perder la respuesta", () => {
    const changed = data({ a: row("new") });
    const result = planMerge(hashes(data()), changed, changed);
    expect(result.toLocal).toEqual([]);
    expect(result.toCloud).toEqual([]);
    expect(result.conflicts).toEqual([]);
    expect(result.merged.Product.a).toBe("new");
  });
  it("no sincroniza sesiones de autenticación o rate limits", () => {
    expect(tables).not.toContain("Session");
    expect(tables).not.toContain("CustomerSession");
    expect(tables).not.toContain("PasswordResetToken");
    expect(tables).not.toContain("RateLimitBucket");
  });
});
