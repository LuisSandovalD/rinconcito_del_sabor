import assert from "node:assert/strict";
import { Pool } from "pg";
import { createLanSync } from "../../src/lib/lan-sync/worker";

// Only disposable loopback test databases are accepted.
const localUrl = process.env.SYNC_TEST_LOCAL_URL!;
const cloudUrl = process.env.SYNC_TEST_CLOUD_URL!;
for (const [url, name] of [[localUrl, "rinconcito_sync_local"], [cloudUrl, "rinconcito_sync_cloud"]] as const) {
  const parsed = new URL(url);
  assert.ok(["localhost", "127.0.0.1"].includes(parsed.hostname));
  assert.equal(parsed.pathname, "/" + name);
}
const local = new Pool({ connectionString: localUrl });
const cloud = new Pool({ connectionString: cloudUrl });
const worker = createLanSync(localUrl, cloudUrl);
try {
  await cloud.query(`INSERT INTO "Zone" (id,name,"updatedAt") VALUES ('sync-zone','Terraza',now())`);
  await cloud.query(`INSERT INTO "User" (id,email,"passwordHash","firstName","lastName","updatedAt") VALUES ('sync-user','sync@example.invalid','fake-test-hash','Luis','Prueba',now())`);
  await worker.initialize();
  const initial = await worker.run();
  assert.equal(initial?.downloaded, 2);
  assert.equal((await local.query(`SELECT name FROM "Zone" WHERE id='sync-zone'`)).rows[0].name, "Terraza");
  await local.query(`UPDATE "Zone" SET name='Salón principal' WHERE id='sync-zone'`);
  await local.query(`UPDATE "User" SET "lastLoginAt"=now(),"failedLogins"=2,"updatedAt"=now() WHERE id='sync-user'`);
  await cloud.query(`INSERT INTO "Zone" (id,name,"updatedAt") VALUES ('sync-zone-2','Patio',now())`);
  const insertOrder = `INSERT INTO "Order" (id, "idempotencyKey", type, "updatedAt") VALUES ($1,$2,'TAKEAWAY',now()) RETURNING number`;
  const lOrder = await local.query(insertOrder, ["local-order", "local-key"]);
  const cOrder = await cloud.query(insertOrder, ["cloud-order", "cloud-key"]);
  assert.notEqual(lOrder.rows[0].number, cOrder.rows[0].number);
  const result = await worker.run();
  assert.equal(result?.uploaded, 2);
  assert.equal(result?.downloaded, 2);
  for (const pool of [local, cloud]) {
    assert.equal((await pool.query(`SELECT count(*)::int AS count FROM "Order"`)).rows[0].count, 2);
    assert.equal((await pool.query(`SELECT name FROM "Zone" WHERE id='sync-zone'`)).rows[0].name, "Salón principal");
  }
  assert.equal((await cloud.query(`SELECT "failedLogins" FROM "User" WHERE id='sync-user'`)).rows[0].failedLogins, 0);
  assert.deepEqual(await worker.run(), { uploaded: 0, downloaded: 0 });
  await local.query(`UPDATE "Zone" SET name='Cambio LAN' WHERE id='sync-zone'`);
  await cloud.query(`UPDATE "Zone" SET name='Cambio nube' WHERE id='sync-zone'`);
  await assert.rejects(worker.run(), /incompatibles/);
  assert.equal((await local.query(`SELECT status FROM rinconcito_sync_state WHERE id=1`)).rows[0].status, "conflict");
  assert.equal((await local.query(`SELECT name FROM "Zone" WHERE id='sync-zone'`)).rows[0].name, "Cambio LAN");
  assert.equal((await cloud.query(`SELECT name FROM "Zone" WHERE id='sync-zone'`)).rows[0].name, "Cambio nube");
  console.log("LAN sync integration: bootstrap, push, pull, isolated auth, order numbering, retry and conflict passed.");
} finally {
  await Promise.all([worker.close(), local.end(), cloud.end()]);
}
