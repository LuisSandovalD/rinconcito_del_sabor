import { Pool, type PoolClient } from "pg";
import { hardenPostgresSslUrl } from "../postgres-url";
import { applyChanges, beginLocked, digest, readColumns, snapshot, verifyMerged } from "./database";
import { planMerge, tables, type Baseline } from "./merge";
import { stateDDL } from "./state";

const LOCAL_NUMBER_START = 1_000_000_000;
export function createLanSync(localUrl: string, cloudUrl: string) {
  const localAddress = new URL(localUrl), cloudAddress = new URL(cloudUrl);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(localAddress.hostname)) throw new Error("DATABASE_URL debe apuntar al PostgreSQL local (loopback).");
  if (localAddress.host === cloudAddress.host && localAddress.pathname === cloudAddress.pathname) throw new Error("Las bases de datos deben ser diferentes.");
  // A real remote database must use certificate validation; loopback is used by CI.
  if (!["localhost", "127.0.0.1", "[::1]"].includes(cloudAddress.hostname)) cloudAddress.searchParams.set("sslmode", "verify-full");
  const target = digest(cloudAddress.host + cloudAddress.pathname + cloudAddress.username);
  const options = { max: 2, connectionTimeoutMillis: 3000, query_timeout: 15000, idleTimeoutMillis: 5000 };
  const local = new Pool({ ...options, connectionString: localUrl });
  const cloud = new Pool({ ...options, connectionString: hardenPostgresSslUrl(cloudAddress.toString()) });

  for (const pool of [local, cloud]) pool.on("error", () => console.warn("[lan-sync] conexión de espera perdida"));

  async function initialize() { await local.query(stateDDL); }
  async function run() {
    const l = await local.connect();
    let r: PoolClient | undefined;
    let locked = false;
    let stage = "local";
    let conflictTables: string[] = [];
    let baseline: Baseline | null = null;
    try {
      const lock = await l.query<{ locked: boolean }>("SELECT pg_try_advisory_lock(902367125) AS locked");
      locked = lock.rows[0].locked;
      if (!locked) return;
      await l.query("UPDATE rinconcito_sync_state SET status='syncing', attempted_at=now(), requested_at=NULL, message=NULL WHERE id=1");
      const state = (await l.query<{ baseline: Baseline | null; target: string | null }>("SELECT baseline,target FROM rinconcito_sync_state WHERE id=1")).rows[0];
      baseline = state.baseline;
      if (state.target && state.target !== target) throw new Error("SYNC_TARGET_CHANGED");
      stage = "cloud";
      r = await cloud.connect();
      await beginLocked(r);
      const remoteColumns = await readColumns(r);
      const remoteData = await snapshot(r);
      stage = "local";
      await beginLocked(l);
      const localColumns = await readColumns(l);
      if (JSON.stringify(remoteColumns) !== JSON.stringify(localColumns)) throw new Error("SYNC_SCHEMA_MISMATCH");
      const localData = await snapshot(l);
      if (!state.baseline && tables.some(table => Object.keys(localData[table]).length)) throw new Error("SYNC_LOCAL_NOT_EMPTY");
      const plan = planMerge(state.baseline ?? {}, localData, remoteData);
      if (plan.conflicts.length) {
        conflictTables = [...new Set(plan.conflicts.map(conflict => conflict.table))];
        throw new Error("SYNC_ROW_CONFLICT");
      }
      if (!state.baseline) {
        const cloudNumber = await r.query<{ maximum: number }>('SELECT COALESCE(max(number),0)::int AS maximum FROM "Order"');
        if (cloudNumber.rows[0].maximum >= LOCAL_NUMBER_START) throw new Error("SYNC_NUMBER_RANGE");
        // Only an empty local database reaches this point. Explicit cloud IDs
        // are copied unchanged; local orders use a separate positive range.
        await l.query('SELECT setval(pg_get_serial_sequence(\'"Order"\', \'number\'), $1, false)', [LOCAL_NUMBER_START]);
      }
      await applyChanges(l, plan.toLocal, localColumns);
      stage = "cloud";
      await applyChanges(r, plan.toCloud, remoteColumns);
      await verifyMerged(r, plan.merged);
      stage = "local";
      await verifyMerged(l, plan.merged);
      await l.query("UPDATE rinconcito_sync_state SET baseline=$1::jsonb,target=$2,status='synced',last_success=now(),uploaded=$3,downloaded=$4,pending_count=0,conflict_tables='{}',message=NULL WHERE id=1",
        [JSON.stringify(plan.merged), target, plan.toCloud.length, plan.toLocal.length]);
      // Commit central first. If local commit fails, the previous baseline
      // remains. Identical already-uploaded rows compare equal on retry.
      stage = "cloud";
      const notice = JSON.stringify({ resource: "sync", action: "updated", at: new Date().toISOString() });
      if (plan.toCloud.length) await r.query("SELECT pg_notify('rinconcito_updates', $1)", [notice]);
      if (plan.toLocal.length) await l.query("SELECT pg_notify('rinconcito_updates', $1)", [notice]);
      await r.query("COMMIT");
      stage = "local";
      await l.query("COMMIT");
      return { uploaded: plan.toCloud.length, downloaded: plan.toLocal.length };
    } catch (error) {
      await Promise.allSettled([l.query("ROLLBACK"), r?.query("ROLLBACK")]);
      const code = error instanceof Error && error.message.startsWith("SYNC_") ? error.message.split(":")[0] : (error as {code?: string})?.code;
      const isConflict = ["SYNC_ROW_CONFLICT", "SYNC_BUSINESS_CONFLICT", "SYNC_VERIFY_MISMATCH", "23505", "23503", "23514"].includes(code ?? "");
      const message = code === "SYNC_LOCAL_NOT_EMPTY" ? "La primera importación requiere una base LAN vacía. No se modificó ningún dato."
        : code === "SYNC_SCHEMA_MISMATCH" ? "Las versiones de las bases de datos no coinciden."
        : code === "SYNC_TARGET_CHANGED" ? "El destino cambió. Revisa la configuración antes de continuar."
        : code === "SYNC_NUMBER_RANGE" ? "El rango de números de pedido local no está disponible."
        : isConflict ? "Hay cambios incompatibles. Los datos se conservaron; se requiere revisión administrativa."
        : stage === "cloud" ? "No se pudo completar la conexión con la nube. Se reintentará." : "No se pudo sincronizar la base local. Se reintentará.";
      if (locked) {
        let pendingCount: number | null = null;
        if (baseline) {
          try {
            const current = await snapshot(l);
            pendingCount = tables.reduce((sum, table) => {
              const before = baseline![table] ?? {}, after = current[table] ?? {};
              return sum + [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(key => before[key] !== after[key]?.hash).length;
            }, 0);
          } catch { /* Unknown is preferable to a misleading zero. */ }
        }
        await l.query("UPDATE rinconcito_sync_state SET status=$1,message=$2,conflict_tables=$3,pending_count=$4 WHERE id=1", [isConflict ? "conflict" : "pending", message, conflictTables, pendingCount]).catch(() => {});
      }
      // Never log credentials, full database errors or row contents.
      console.warn("[lan-sync]", code ?? "connection_error", stage);
      throw new Error(message);
    } finally {
      r?.release();
      if (locked) await l.query("SELECT pg_advisory_unlock(902367125)").catch(() => {});
      l.release();
    }
  }
  return { initialize, run, close: async () => { await Promise.all([local.end(), cloud.end()]); },
    requested: async () => Boolean((await local.query("SELECT requested_at FROM rinconcito_sync_state WHERE id=1")).rows[0]?.requested_at) };
}
