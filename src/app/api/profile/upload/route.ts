import { handleApiError, ok, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { cloudinaryService } from "@/services/storage/cloudinary.service";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    await readJson(request);
    return ok(cloudinaryService.createUploadSignature(`users/${user.id}`));
  } catch (error) { return handleApiError(error); }
}
