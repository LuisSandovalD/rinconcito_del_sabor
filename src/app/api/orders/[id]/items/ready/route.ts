import { z } from "zod";
import { handleApiError, ok, readJson } from "@/lib/api";
import { requirePermission } from "@/lib/auth";
import { markOrderItemsReady } from "@/services/orders.service";

const schema = z.object({ itemIds: z.array(z.string().min(1)).min(1).max(500) });
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermission("kitchen.complete");
    const { itemIds } = schema.parse(await readJson(request));
    const { id } = await context.params;
    return ok(await markOrderItemsReady(id, itemIds, user.id));
  } catch (error) { return handleApiError(error); }
}
