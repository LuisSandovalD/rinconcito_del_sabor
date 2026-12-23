// Parent-before-child order follows the Prisma foreign keys. Auth sessions,
// reset tokens and rate-limit counters stay on their originating server.
export const tables = [
  "User", "Role", "Permission", "UserRole", "RolePermission", "RestaurantSettings",
  "Zone", "RestaurantTable", "Station", "Category", "Product", "ProductVariant",
  "ProductAddon", "Ingredient", "RecipeItem", "Customer", "TableSession", "Order",
  "OrderItem", "OrderItemModifier", "OrderStatusHistory", "KitchenTicket",
  "InventoryMovement", "Sale", "CashRegister", "CashSession", "Payment",
  "CashMovement", "Reservation", "DeliveryOrder", "DeliveryConsent", "Promotion",
  "Notification", "FiscalDocument", "AuditLog", "IdempotencyOperation"
] as const;
export type Table = typeof tables[number];
export const keys = (table: Table): string[] => ({
  UserRole: ["userId", "roleId"], RolePermission: ["roleId", "permissionId"],
  RecipeItem: ["productId", "ingredientId"]
} as Partial<Record<Table, string[]>>)[table] ?? ["id"];
export const excluded = (table: Table): string[] =>
  table === "User" || table === "Customer" ? ["failedLogins", "lockedUntil", "lastLoginAt", "updatedAt"] : [];

export type Row = { hash: string; json: string };
export type Snapshot = Record<string, Record<string, Row>>;
export type Baseline = Record<string, Record<string, string>>;
export type Change = { table: Table; key: string; row?: Row };
export type Conflict = { table: Table; key: string };
export function hashes(snapshot: Snapshot): Baseline {
  return Object.fromEntries(tables.map(table => [table, Object.fromEntries(
    Object.entries(snapshot[table] ?? {}).map(([key, row]) => [key, row.hash])
  )]));
}
export function planMerge(base: Baseline, local: Snapshot, cloud: Snapshot) {
  const toLocal: Change[] = [], toCloud: Change[] = [], conflicts: Conflict[] = [];
  const merged: Baseline = {};
  for (const table of tables) {
    const left = local[table] ?? {}, right = cloud[table] ?? {}, old = base[table] ?? {};
    merged[table] = {};
    for (const key of new Set([...Object.keys(old), ...Object.keys(left), ...Object.keys(right)])) {
      const l = left[key], r = right[key], b = old[key];
      let chosen: Row | undefined;
      if (l?.hash === r?.hash) chosen = l;
      else if (l?.hash === b) { chosen = r; toLocal.push({ table, key, row: r }); }
      else if (r?.hash === b) { chosen = l; toCloud.push({ table, key, row: l }); }
      else { conflicts.push({ table, key }); continue; }
      if (chosen) merged[table][key] = chosen.hash;
    }
  }
  return { toLocal, toCloud, conflicts, merged };
}
