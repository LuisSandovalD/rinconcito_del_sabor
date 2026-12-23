"use client";

export type OfflineRecord<T = unknown> = {
  scope: string;
  collection: string;
  id: string;
  value: T;
  updatedAt: number;
};

export type PendingOperation = {
  scope: string;
  operationId: string;
  collection: string;
  id: string;
  kind: "upsert" | "delete";
  value?: unknown;
  createdAt: number;
};

const DB_NAME = "rinconcito-offline";
const DB_VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      const records = db.createObjectStore("records", {
        keyPath: ["scope", "collection", "id"],
      });
      records.createIndex("collection", ["scope", "collection"]);
      const queue = db.createObjectStore("outbox", {
        keyPath: ["scope", "operationId"],
      });
      queue.createIndex("scope", "scope");
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
  });
}

async function transaction<T>(
  stores: string[],
  mode: IDBTransactionMode,
  run: (tx: IDBTransaction) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      tx.onabort = () => reject(tx.error ?? new Error("Transacción cancelada"));
      tx.onerror = () => reject(tx.error);
      const request = run(tx);
      tx.oncomplete = () => resolve(request.result);
    });
  } finally {
    db.close();
  }
}

export function readCollection<T>(scope: string, collection: string) {
  return transaction<OfflineRecord<T>[]>(["records"], "readonly", (tx) =>
    tx.objectStore("records").index("collection").getAll([scope, collection]),
  );
}

export function cacheRecord<T>(record: OfflineRecord<T>) {
  return transaction(["records"], "readwrite", (tx) =>
    tx.objectStore("records").put(record),
  );
}

// The local change and its outbox entry commit together or neither commits.
export async function saveOffline(
  scope: string,
  collection: string,
  id: string,
  kind: PendingOperation["kind"],
  value?: unknown,
): Promise<PendingOperation> {
  if (!scope || !collection || !id) throw new Error("Identificador inválido");
  const operation: PendingOperation = {
    scope, collection, id, kind, value,
    operationId: crypto.randomUUID(),
    createdAt: Date.now(),
  };
  await transaction(["records", "outbox"], "readwrite", (tx) => {
    const records = tx.objectStore("records");
    if (kind === "delete") records.delete([scope, collection, id]);
    else records.put({ scope, collection, id, value, updatedAt: operation.createdAt });
    return tx.objectStore("outbox").add(operation);
  });
  return operation;
}

export async function listPending(scope: string): Promise<PendingOperation[]> {
  const operations = await transaction<PendingOperation[]>(["outbox"], "readonly", (tx) =>
    tx.objectStore("outbox").index("scope").getAll(scope),
  );
  return operations.sort((a, b) => a.createdAt - b.createdAt);
}

// Call only after the central server confirms durable acceptance.
export function acknowledgeOperation(scope: string, operationId: string, removeOrderDraft = false) {
  return transaction(["outbox", "records"], "readwrite", (tx) => {
    const outbox = tx.objectStore("outbox");
    if (removeOrderDraft) {
      const get = outbox.get([scope, operationId]);
      get.onsuccess = () => {
        const entry = get.result as PendingOperation | undefined;
        if (entry?.collection === "order-submit") tx.objectStore("records").delete([scope, entry.collection, entry.id]);
      };
    }
    return outbox.delete([scope, operationId]);
  });
}

export async function requestPersistentStorage(): Promise<boolean> {
  return (await navigator.storage?.persist?.()) ?? false;
}
