import argon2 from "argon2";
import { handleApiError, ok, readJson } from "@/lib/api";
import { requireUser, SESSION_COOKIE } from "@/lib/auth";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ConflictError, ValidationError } from "@/lib/errors";
import { passwordChangeSchema } from "@/lib/profile";
import { rateLimit } from "@/lib/rate-limit";
import { recordAudit } from "@/services/audit.service";

export async function POST(request: Request) {
  try {
    const actor = await requireUser();
    const input = passwordChangeSchema.parse(await readJson(request));
    await rateLimit(`profile-password:${actor.id}`, 5, 15 * 60_000);
    const user = await db.user.findUniqueOrThrow({ where: { id: actor.id }, select: { passwordHash: true } });
    if (!await argon2.verify(user.passwordHash, input.currentPassword)) throw new ValidationError("La contraseña actual no es correcta.");
    const passwordHash = await argon2.hash(input.newPassword, { type: argon2.argon2id });
    await db.$transaction(async tx => {
      // Prevent two concurrent password changes from overwriting each other.
      const updated = await tx.user.updateMany({ where: { id: actor.id, passwordHash: user.passwordHash, status: "ACTIVE" }, data: { passwordHash, failedLogins: 0, lockedUntil: null } });
      if (!updated.count) throw new ConflictError("Tu cuenta cambió. Inicia sesión nuevamente.");
      const now = new Date();
      await tx.session.updateMany({ where: { userId: actor.id, revokedAt: null }, data: { revokedAt: now } });
      await tx.passwordResetToken.updateMany({ where: { userId: actor.id, usedAt: null }, data: { usedAt: now } });
      await recordAudit(tx, { userId: actor.id, action: "PASSWORD_CHANGED", module: "security", entity: "User", entityId: actor.id });
    });
    (await cookies()).delete(SESSION_COOKIE);
    return ok({ success: true });
  } catch (error) { return handleApiError(error); }
}
