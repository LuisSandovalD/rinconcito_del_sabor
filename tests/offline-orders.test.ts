import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../src/lib/client-api";
import { flushOrders, pendingOrders, queueOrder, type QueuedOrder } from "../src/lib/offline/order-queue";
import { readCollection } from "../src/lib/offline/storage";

vi.mock("../src/lib/client-api", () => ({
  api: vi.fn(),
  ClientApiError: class extends Error {}
}));
const id = () => crypto.randomUUID();
function order(scope: string): QueuedOrder {
  return { idempotencyKey: id(), expectedUserId: scope, tableId: "mesa-1", expectedTableVersion: 2, guestCount: 2, items: [{ productId: "plato", quantity: 1 }] };
}
beforeEach(() => { vi.mocked(api).mockReset(); });
describe("cola de pedidos offline", () => {
  it("guarda una operación y reutiliza la misma clave al reintentar", async () => {
    const scope = id(), input = order(scope);
    const first = await queueOrder(scope, input);
    const repeat = await queueOrder(scope, input);
    expect(first.operationId).toEqual(repeat.operationId);
    expect(await pendingOrders(scope)).toHaveLength(1);
    expect((await readCollection(scope, "order-submit"))[0].value).toEqual(input);
  });
  it("no borra un pedido si falla la red o cambia la mesa", async () => {
    const scope = id(), input = order(scope);
    vi.mocked(api).mockResolvedValue({ id: scope, permissions: ["orders.create"] });
    await queueOrder(scope, input);
    await expect(flushOrders(scope, async () => { throw Error("conflicto"); })).rejects.toThrow("conflicto");
    expect(await pendingOrders(scope)).toHaveLength(1);
  });
  it("no permite enviar pedidos de otra sesión", async () => {
    const scope = id(), input = order(scope);
    vi.mocked(api).mockResolvedValue({ id: "otro usuario", permissions: ["orders.create"] });
    const send = vi.fn();
    await queueOrder(scope, input);
    await expect(flushOrders(scope, send)).rejects.toThrow("sesión original");
    expect(send).not.toHaveBeenCalled();
    expect(await pendingOrders(scope)).toHaveLength(1);
  });
  it("elimina el borrador solo después de recibir confirmación", async () => {
    const scope = id(), input = order(scope);
    vi.mocked(api).mockResolvedValue({ id: scope, permissions: ["orders.create"] });
    await queueOrder(scope, input);
    const send = vi.fn().mockResolvedValue({ id: "pedido confirmado" });
    expect(await flushOrders(scope, send)).toBe(1);
    expect(send).toHaveBeenCalledWith(input);
    expect(await pendingOrders(scope)).toHaveLength(0);
    expect(await readCollection(scope, "order-submit")).toHaveLength(0);
  });
});
