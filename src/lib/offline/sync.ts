"use client";

import { acknowledgeOperation, listPending, type PendingOperation } from "./storage";

export type RemoteChange = {
  collection: string;
  id: string;
  kind: "upsert" | "delete";
  value?: unknown;
  version: string;
};

export interface SyncTransport {
  push(operation: PendingOperation): Promise<{ operationId: string; accepted: boolean }>;
  pull(cursor: string | null): Promise<{ changes: RemoteChange[]; cursor: string; hasMore: boolean }>;
}

// Implementations must atomically apply changes and persist the cursor,
// preserving pending local edits and recording conflicts for resolution.
export interface SyncReplica {
  getCursor(scope: string): Promise<string | null>;
  applyPage(scope: string, changes: RemoteChange[], cursor: string): Promise<void>;
}

export function createSyncEngine(scope: string, transport: SyncTransport, replica: SyncReplica) {
  let active: Promise<void> | undefined;

  async function run() {
    for (const operation of await listPending(scope)) {
      const result = await transport.push(operation);
      if (!result.accepted || result.operationId !== operation.operationId) {
        throw new Error("Operación pendiente de confirmación o resolución");
      }
      await acknowledgeOperation(scope, operation.operationId);
    }
    let cursor = await replica.getCursor(scope);
    for (let page = 0; page < 100; page++) {
      const result = await transport.pull(cursor);
      if (result.hasMore && result.cursor === cursor) {
        throw new Error("El cursor de sincronización no avanzó");
      }
      await replica.applyPage(scope, result.changes, result.cursor);
      cursor = result.cursor;
      if (!result.hasMore) return;
    }
    throw new Error("Quedan páginas pendientes; vuelva a sincronizar");
  }

  function sync(): Promise<void> {
    if (active) return active;
    active = run().finally(() => { active = undefined; });
    return active;
  }

  function start(onError: (error: unknown) => void, intervalMs = 30000) {
    const attempt = () => {
      if (navigator.onLine) void sync().catch(onError);
    };
    window.addEventListener("online", attempt);
    const timer = window.setInterval(attempt, intervalMs);
    attempt();
    return () => {
      window.removeEventListener("online", attempt);
      window.clearInterval(timer);
    };
  }

  return { sync, start };
}
