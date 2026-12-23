import { handleApiError, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
type State = { status: string; attempted_at: Date | null; last_success: Date | null; uploaded: number; downloaded: number; pending_count: number | null; conflict_tables: string[]; message: string | null; requested_at: Date | null };

export async function GET() {
  try {
    const user = await requireUser();
    if (process.env.LAN_MODE !== "1") return ok({ mode: "cloud", status: "cloud", canSync: false });
    const available = await db.$queryRaw<Array<{ exists: boolean }>>`SELECT to_regclass('public.rinconcito_sync_state') IS NOT NULL AS exists`;
    const canSync = user.permissions.includes("settings.update") || user.permissions.includes("settings.manage");
    if (!available[0]?.exists) return ok({ mode: "lan", status: "unconfigured", canSync: false });
    const rows = await db.$queryRaw<State[]>`SELECT status,attempted_at,last_success,uploaded,downloaded,pending_count,conflict_tables,message,requested_at FROM rinconcito_sync_state WHERE id=1`;
    const row = rows[0];
    if (!row) return ok({ mode: "lan", status: "unconfigured", canSync: false });
    const stale = !row.attempted_at || Date.now() - row.attempted_at.getTime() > 90_000;
    return ok({ mode: "lan", status: stale ? "pending" : row.status, canSync,
      lastSuccess: row.last_success, requested: Boolean(row.requested_at),
      uploaded: row.uploaded, downloaded: row.downloaded, pendingCount: row.pending_count,
      conflicts: canSync ? row.conflict_tables : [],
      message: stale ? "El servicio de sincronización aún no está activo o no responde." : row.message });
  } catch (error) { return handleApiError(error); }
}
