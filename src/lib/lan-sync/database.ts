import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { excluded, keys, tables, type Baseline, type Change, type Snapshot, type Table } from "./merge";

const q = (name: string) => '"' + name.replaceAll('"', '""') + '"';
const relation = (table: Table) => 'public.' + q(table);
const keyExpr = (table: Table) => 'jsonb_build_array(' + keys(table).map(key => 't.' + q(key)).join(',') + ')::text';
const rowExpr = (table: Table) => excluded(table).length
  ? "to_jsonb(t) - ARRAY[" + excluded(table).map(col => "'" + col + "'").join(",") + "]::text[]"
  : "to_jsonb(t)";
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export async function beginLocked(client: PoolClient) {
  await client.query("BEGIN");
  await client.query("SET LOCAL TIME ZONE 'UTC'; SET LOCAL lock_timeout = '1500ms'; SET LOCAL statement_timeout = '12s'; SET LOCAL idle_in_transaction_session_timeout = '45s'");
  await client.query("LOCK TABLE " + [...tables].sort().map(relation).join(", ") + " IN SHARE ROW EXCLUSIVE MODE");
}

export async function snapshot(client: PoolClient): Promise<Snapshot> {
  const snapshot: Snapshot = Object.fromEntries(tables.map(table => [table, {}]));
  const result = await client.query<{ table_name: Table; row_key: string; row_json: string }>(
    tables.map(table => `SELECT '${table}' AS table_name, ${keyExpr(table)} AS row_key, (${rowExpr(table)})::text AS row_json FROM ${relation(table)} t`).join(" UNION ALL ")
  );
  for (const row of result.rows) snapshot[row.table_name][row.row_key] = { json: row.row_json, hash: digest(row.row_json) };
  return snapshot;
}

export async function readColumns(client: PoolClient) {
  const result = await client.query<{ table_name: Table; column_name: string; data_type: string; udt_name: string }>(
    "SELECT table_name, column_name, data_type, udt_name FROM information_schema.columns WHERE table_schema='public' AND table_name = ANY($1::text[]) ORDER BY table_name, ordinal_position", [tables]);
  return result.rows;
}
export async function applyChanges(client: PoolClient, changes: Change[], columns: Awaited<ReturnType<typeof readColumns>>) {
  // Delete child rows first. Inserts and updates are parent-first. All changes
  // run in one transaction; unique/FK failures roll it back, never overwrite.
  for (const table of [...tables].reverse()) {
    const deleted = changes.filter(change => change.table === table && !change.row).map(change => change.key);
    if (deleted.length) await client.query(`DELETE FROM ${relation(table)} t WHERE ${keyExpr(table)} = ANY($1::text[])`, [deleted]);
  }
  for (const table of tables) {
    const values = changes.filter(change => change.table === table && change.row).map(change => change.row!.json);
    if (!values.length) continue;
    const replicated = columns.filter(col => col.table_name === table && !excluded(table).includes(col.column_name)).map(col => col.column_name);
    const fields = replicated.map(q);
    const insertFields = [...fields], selects = [...fields];
    if (excluded(table).includes("updatedAt")) { insertFields.push(q("updatedAt")); selects.push("now()"); }
    const mutable = replicated.filter(col => !keys(table).includes(col));
    const updates = mutable.map(col => `${q(col)} = EXCLUDED.${q(col)}`);
    if (excluded(table).includes("updatedAt")) updates.push('"updatedAt" = now()');
    // Leave failedLogins/lockedUntil/lastLoginAt untouched on both servers.
    for (let offset = 0; offset < values.length; offset += 250) {
      const json = "[" + values.slice(offset, offset + 250).join(",") + "]";
      await client.query(`INSERT INTO ${relation(table)} (${insertFields.join(",")}) SELECT ${selects.join(",")} FROM jsonb_populate_recordset(NULL::${relation(table)}, $1::jsonb) ON CONFLICT (${keys(table).map(q).join(",")}) ${updates.length ? "DO UPDATE SET " + updates.join(",") : "DO NOTHING"}`, [json]);
    }
  }
}
export async function verifyMerged(client: PoolClient, expected: Baseline) {
  const actual = await snapshot(client);
  for (const table of tables) {
    const rows = actual[table] ?? {}, desired = expected[table] ?? {};
    if (Object.keys(rows).length !== Object.keys(desired).length || Object.entries(rows).some(([id, row]) => desired[id] !== row.hash)) {
      throw new Error("SYNC_VERIFY_MISMATCH:" + table);
    }
  }
  // Cross-row invariants not covered by Prisma's unique constraints.
  const duplicates = await client.query(`SELECT 1 FROM "TableSession" WHERE status = 'OPEN' GROUP BY "tableId" HAVING count(*) > 1
    UNION ALL SELECT 1 FROM "CashSession" WHERE status = 'OPEN' GROUP BY "registerId" HAVING count(*) > 1
    UNION ALL SELECT 1 FROM "Order" WHERE status NOT IN ('PAID','CANCELLED','VOIDED') AND "tableSessionId" IS NOT NULL GROUP BY "tableSessionId" HAVING count(*) > 1 LIMIT 1`);
  if (duplicates.rowCount) throw new Error("SYNC_BUSINESS_CONFLICT");
}
