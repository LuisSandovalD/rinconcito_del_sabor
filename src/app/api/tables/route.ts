import { handleApiError, ok } from "@/lib/api";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  try {
    await requirePermission("tables.view");
    const zones = await db.zone.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true,
        tables: {
          where: { active: true },
          orderBy: { number: "asc" },
          select: { id: true, number: true, capacity: true, status: true, version: true,
            orders: {
              where: { status: { notIn: ["PAID", "CANCELLED", "VOIDED"] } },
              orderBy: { openedAt: "desc" },
              take: 1,
              select: { id: true, number: true, status: true, total: true, sentAt: true, waiter: { select: { firstName: true, lastName: true } }, items: true }
            },
            tableSessions: { where: { status: "OPEN" }, orderBy: { openedAt: "desc" }, take: 1, select: { openedAt: true, guestCount: true } }
          }
        }
      }
    });
    return ok(zones);
  } catch (error) { return handleApiError(error); }
}
