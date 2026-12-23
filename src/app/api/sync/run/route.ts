import { assertSameOrigin, handleApiError, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AuthorizationError, ConflictError } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    if (!user.permissions.includes("settings.update") && !user.permissions.includes("settings.manage")) throw new AuthorizationError();
    if (process.env.LAN_MODE !== "1") throw new ConflictError("La sincronización se ejecuta desde el servidor local.");
    const available = await db.$queryRaw<Array<{ exists: boolean }>>`SELECT to_regclass('public.rinconcito_sync_state') IS NOT NULL AS exists`;
    if (!available[0]?.exists) throw new ConflictError("Primero configura el servicio de sincronización local.");
    const affected = await db.$executeRaw`UPDATE rinconcito_sync_state SET requested_at=now() WHERE id=1`;
    if (!affected) throw new ConflictError("El servicio de sincronización no está inicializado.");
    return ok({ requested: true }, { status: 202 });
  } catch (error) { return handleApiError(error); }
}
