import { z } from "zod";
import { handleApiError, ok, readJson } from "@/lib/api";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { recordAudit } from "@/services/audit.service";

const select = { id: true, name: true, phone: true, email: true, status: true, createdAt: true, _count: { select: { orders: true } } } as const;
const schema = z.strictObject({ name: z.string().trim().min(2).max(120), phone: z.string().trim().min(6).max(30).nullable(), email: z.email().transform(value => value.toLowerCase()).nullable() });

export async function GET() {
  try { await requirePermission("customers.view"); return ok(await db.customer.findMany({ select, orderBy: { name: "asc" } })); } catch (error) { return handleApiError(error); }
}
export async function POST(request: Request) {
  try {
    const user = await requirePermission("customers.create");
    const input = schema.parse(await readJson(request));
    const customer = await db.$transaction(async tx => {
      const row = await tx.customer.create({ data: input, select });
      await recordAudit(tx, { userId: user.id, action: "CUSTOMER_CREATED", module: "customers", entity: "Customer", entityId: row.id });
      return row;
    });
    return ok(customer, { status: 201 });
  } catch (error) { return handleApiError(error); }
}
