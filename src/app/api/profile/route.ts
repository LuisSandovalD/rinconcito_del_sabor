import { handleApiError, ok, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { ValidationError } from "@/lib/errors";
import { db } from "@/lib/db";
import { profileInputSchema } from "@/lib/profile";
import { recordAudit } from "@/services/audit.service";

// Explicit allowlist: never serialize passwords, hashes, tokens or internal security counters.
const select = { id: true, firstName: true, lastName: true, email: true, phone: true, avatarUrl: true, status: true, createdAt: true, updatedAt: true, lastLoginAt: true } as const;
export async function GET() {
  try {
    const user = await requireUser();
    return ok({ ...await db.user.findUniqueOrThrow({ where: { id: user.id }, select }), roles: user.roles, permissions: user.permissions });
  } catch (error) { return handleApiError(error); }
}
export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const input = profileInputSchema.parse(await readJson(request));
    const profile = await db.$transaction(async tx => {
      const current = await tx.user.findUniqueOrThrow({ where: { id: user.id }, select: { avatarUrl: true } });
      if (input.avatarUrl && input.avatarUrl !== current.avatarUrl) {
        const url = new URL(input.avatarUrl);
        if (!url.pathname.startsWith(`/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`) || !url.pathname.includes(`/restaurant/users/${user.id}/`)) throw new ValidationError("Sube una fotografía desde tu perfil.");
      }
      const result = await tx.user.update({ where: { id: user.id }, data: input, select });
      await recordAudit(tx, { userId: user.id, action: "PROFILE_UPDATED", module: "users", entity: "User", entityId: user.id });
      return result;
    });
    return ok({ ...profile, roles: user.roles, permissions: user.permissions });
  } catch (error) { return handleApiError(error); }
}
