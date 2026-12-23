import { z } from "zod";
import { handleApiError, ok, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { ValidationError } from "@/lib/errors";
import { db } from "@/lib/db";
import { recordAudit } from "@/services/audit.service";

const select = { id: true, firstName: true, lastName: true, email: true, avatarUrl: true, createdAt: true } as const;
const schema = z.strictObject({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  avatarUrl: z.url().refine(value => { const url = new URL(value); return url.protocol === "https:" && url.hostname === "res.cloudinary.com" && url.pathname.startsWith(`/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`); }, "Imagen no válida").nullable()
});
export async function GET() {
  try {
    const user = await requireUser();
    return ok({ ...await db.user.findUniqueOrThrow({ where: { id: user.id }, select }), roles: user.roles });
  } catch (error) { return handleApiError(error); }
}
export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const input = schema.parse(await readJson(request));
    const profile = await db.$transaction(async tx => {
      const current = await tx.user.findUniqueOrThrow({ where: { id: user.id }, select: { avatarUrl: true } });
      if (input.avatarUrl && input.avatarUrl !== current.avatarUrl && !new URL(input.avatarUrl).pathname.includes(`/restaurant/users/${user.id}/`)) throw new ValidationError("Sube una fotografía desde tu perfil.");
      const result = await tx.user.update({ where: { id: user.id }, data: input, select });
      await recordAudit(tx, { userId: user.id, action: "PROFILE_UPDATED", module: "users", entity: "User", entityId: user.id });
      return result;
    });
    return ok({ ...profile, roles: user.roles });
  } catch (error) { return handleApiError(error); }
}
