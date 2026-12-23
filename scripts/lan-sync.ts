import "dotenv/config";
import { createLanSync } from "../src/lib/lan-sync/worker";

if (process.env.LAN_MODE !== "1") throw new Error("LAN_MODE=1 es obligatorio; no ejecutar en Vercel.");
const url = process.env.DATABASE_URL, cloud = process.env.SYNC_CLOUD_DATABASE_URL;
if (!url || !cloud) throw new Error("Configura DATABASE_URL local y SYNC_CLOUD_DATABASE_URL central.");
const sync = createLanSync(url, cloud);
await sync.initialize();
let stopping = false;
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => { stopping = true; });
let nextAttempt = 0;
try {
  while (!stopping) {
    try {
      if (Date.now() >= nextAttempt || await sync.requested()) {
        nextAttempt = Date.now() + 30_000;
        await sync.run();
      }
    } catch {
      if (process.argv.includes("--once")) { process.exitCode = 1; break; }
      /* The worker persists its status; retry on the next interval. */
    }
    if (process.argv.includes("--once")) break;
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
} finally { await sync.close(); }
