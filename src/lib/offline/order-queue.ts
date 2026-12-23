"use client";

import { api, ClientApiError } from "../client-api";
import { acknowledgeOperation, listPending, saveOffline, type PendingOperation } from "./storage";

export type QueuedOrder = {
  idempotencyKey: string;
  tableId: string;
  guestCount: number;
  expectedUserId: string;
  expectedTableVersion: number;
  display?: { tableNumber: number; items: { name: string; quantity: number }[] };
  items: { productId: string; quantity: number; notes?: string; modifiers?: { name: string; priceDelta: number }[] }[];
};
const COLLECTION = "order-submit";
export function pendingOrders(scope: string) {
  return listPending(scope).then(rows => rows.filter(row => row.collection === COLLECTION));
}
export async function queueOrder(scope: string, order: QueuedOrder) {
  // Same idempotency key is used for retries if the original response was lost.
  const previous = (await pendingOrders(scope)).find(row => row.id === order.idempotencyKey);
  return previous ?? saveOffline(scope, COLLECTION, order.idempotencyKey, "upsert", order);
}
export async function flushOrders(scope: string, send: (order: QueuedOrder) => Promise<unknown> = order =>
  api("/api/orders", { method: "POST", body: JSON.stringify(order) })) {
  const session = await api<{ id: string; permissions: string[] } | null>("/api/auth/session");
  if (session?.id !== scope || !session.permissions.includes("orders.create")) throw new Error("Se requiere la sesión original para sincronizar pedidos.");
  let sent = 0;
  for (const row of await pendingOrders(scope)) {
    await send({ ...row.value as QueuedOrder, expectedUserId: scope });
    await acknowledgeOperation(scope, row.operationId, true);
    sent++;
  }
  return sent;
}
export function queueError(error: unknown) {
  return error instanceof ClientApiError && error.status === 409
    ? "Una mesa o pedido cambió. Revisa el pedido pendiente antes de enviarlo."
    : error instanceof Error ? error.message : "No fue posible enviar el pedido.";
}
export type PendingOrder = PendingOperation;

export async function confirmReviewedOrder(scope: string, row: PendingOperation, version: number) {
  if (row.scope !== scope || row.collection !== COLLECTION) throw new Error("Pedido inválido.");
  const order = row.value as QueuedOrder;
  // The original idempotency key is never changed, even when a waiter reviews
  // a different occupation of the same table.
  await api("/api/orders", { method: "POST", body: JSON.stringify({ ...order, expectedUserId: scope, expectedTableVersion: version }) });
  await acknowledgeOperation(scope, row.operationId, true);
}
