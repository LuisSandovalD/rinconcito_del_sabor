import { Pool, type Notification, type PoolClient } from "pg";
import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { hardenPostgresSslUrl } from "@/lib/postgres-url";

const CHANNEL = "rinconcito_updates";
type Subscriber = { event: (event: RealtimeEvent) => void; error: (error: Error) => void };
type ListenerHub = { subscribers: Set<Subscriber>; connection?: Promise<PoolClient> };
const globalForRealtime = globalThis as unknown as { realtimePool?: Pool; realtimeHub?: ListenerHub };

export type RealtimeEvent = {
  resource: string;
  action: "created" | "updated" | "deleted" | "status_changed";
  id?: string;
  at: string;
};

function getPool() {
  if (!globalForRealtime.realtimePool) {
    globalForRealtime.realtimePool = new Pool({
      connectionString: hardenPostgresSslUrl(getServerEnv().DATABASE_URL),
      max: 2,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 2_000,
      query_timeout: 2_000
    });
  }
  return globalForRealtime.realtimePool;
}

export async function publishRealtimeEvent(event: Omit<RealtimeEvent, "at">) {
  const payload = JSON.stringify({ ...event, at: new Date().toISOString() } satisfies RealtimeEvent);
  try {
    await getPool().query("SELECT pg_notify($1, $2)", [CHANNEL, payload]);
  } catch (error) {
    // The database transaction has already completed at every call site. A
    // notification failure must not make a confirmed order look unsuccessful.
    logger.warn("Realtime notification could not be published", {
      resource: event.resource,
      action: event.action,
      errorName: error instanceof Error ? error.name : "UnknownError",
      errorCode: typeof error === "object" && error && "code" in error ? String(error.code) : undefined
    });
  }
}

export async function subscribeRealtime(onEvent: (event: RealtimeEvent) => void, onError: (error: Error) => void = () => {}) {
  const hub = globalForRealtime.realtimeHub ??= { subscribers: new Set() };
  const subscriber = { event: onEvent, error: onError };
  hub.subscribers.add(subscriber);
  if (!hub.connection) {
    hub.connection = (async () => {
      const client = await getPool().connect();
      const handleNotification = (message: Notification) => {
        if (message.channel !== CHANNEL || !message.payload) return;
        try {
          const event = JSON.parse(message.payload) as RealtimeEvent;
          for (const listener of hub.subscribers) listener.event(event);
        } catch { /* Ignore malformed events. */ }
      };
      client.on("notification", handleNotification);
      client.once("error", error => {
        client.removeListener("notification", handleNotification);
        hub.connection = undefined;
        client.release(error);
        for (const listener of [...hub.subscribers]) listener.error(error);
        hub.subscribers.clear();
      });
      try { await client.query(`LISTEN "${CHANNEL}"`); }
      catch (error) { client.removeListener("notification", handleNotification); client.removeAllListeners("error"); client.release(error as Error); throw error; }
      return client;
    })().catch(error => { hub.connection = undefined; throw error; });
  }
  try { await hub.connection; }
  catch (error) { hub.subscribers.delete(subscriber); throw error; }
  return async () => { hub.subscribers.delete(subscriber); };
}
