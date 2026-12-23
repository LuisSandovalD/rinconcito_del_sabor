import "dotenv/config";
import { spawn } from "node:child_process";
import { resolve } from "node:path";

if (process.env.LAN_MODE !== "1") throw new Error("Configura LAN_MODE=1 en la copia local.");
const local = new URL(process.env.DATABASE_URL ?? "");
if (!["127.0.0.1", "localhost", "[::1]"].includes(local.hostname)) throw new Error("DATABASE_URL debe apuntar a la base local.");
if (!process.env.APP_URL?.startsWith("https://")) throw new Error("La PWA LAN requiere un APP_URL HTTPS.");
const bin = name => resolve("node_modules", ...name.split("/"));
const children = [
  spawn(process.execPath, [bin("next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", "3000"], { stdio: "inherit", env: process.env }),
  spawn(process.execPath, ["--import", "tsx", "scripts/lan-sync.ts"], { stdio: "inherit", env: process.env })
];
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill();
}
for (const child of children) {
  child.on("exit", code => { if (!stopping) stop(code ?? 1); });
  child.on("error", () => stop(1));
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
