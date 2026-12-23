import assert from "node:assert/strict";

const baseUrl = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const password = process.env.E2E_PASSWORD;
if (!password) throw new Error("E2E_PASSWORD is required.");

type JsonResult<T> = { data: T; error?: string };
let cookie = "";

async function request<T>(path: string, init: RequestInit = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { "content-type": "application/json", origin: baseUrl, ...(cookie ? { cookie } : {}), ...init.headers }
  });
  if (path === "/api/auth/unified-login") {
    const sessionCookie = response.headers
      .getSetCookie()
      .map(value => value.split(";", 1)[0])
      .find(value => /^(?:__Host-)?rinconcito_session=/.test(value));
    cookie = sessionCookie ?? "";
  }
  const body = await response.json() as JsonResult<T>;
  if (!response.ok) throw new Error(`${path}: ${body.error ?? response.status}`);
  return body.data;
}

const login = await request<{ kind: "staff"; name: string }>("/api/auth/unified-login", { method: "POST", body: JSON.stringify({ email: "admin@rinconcito.pe", password }) });
const zones = await request<Array<{ tables: Array<{ id: string; number: number; status: string; version: number }> }>>("/api/tables");
const catalog = await request<{ products: Array<{ id: string; name: string }> }>("/api/products?available=true");
const cash = await request<{ session: { id: string } | null; registers: Array<{ id: string }> }>("/api/cash");
if (!cash.session) await request("/api/cash", { method: "POST", body: JSON.stringify({ action: "open", registerId: cash.registers[0].id, amount: 100, idempotencyKey: crypto.randomUUID() }) });

const table = zones.flatMap(zone => zone.tables).find(item => item.status === "FREE");
const lomo = catalog.products.find(item => item.name === "Lomo saltado");
const lemonade = catalog.products.find(item => item.name === "Limonada frozen");
if (!table || !lomo || !lemonade) throw new Error("Seed data is incomplete.");

const input = { idempotencyKey: crypto.randomUUID(), tableId: table.id, expectedTableVersion: table.version, guestCount: 2, items: [{ productId: lomo.id, quantity: 1, notes: "Sin cebolla", modifiers: [{ name: "Carne 3/4", priceDelta: 0 }] }, { productId: lemonade.id, quantity: 1 }] };
const submit = (data: typeof input) => request<{ id: string; number: number; total: string; items: Array<{ id: string }> }>("/api/orders", { method: "POST", body: JSON.stringify(data) });
const order = await submit(input);
assert.equal((await submit(input)).id, order.id, "A repeated offline key must return the confirmed order");
await assert.rejects(submit({ ...input, idempotencyKey: crypto.randomUUID() }), /mesa cambió/i);
await request(`/api/orders/${order.id}/status`, { method: "PATCH", body: JSON.stringify({ action: "start" }) });
await request(`/api/orders/${order.id}/items/ready`, { method: "PATCH", body: JSON.stringify({ itemIds: order.items.map(item => item.id) }) });
await request(`/api/orders/${order.id}/status`, { method: "PATCH", body: JSON.stringify({ action: "deliver" }) });
await request(`/api/orders/${order.id}/status`, { method: "PATCH", body: JSON.stringify({ action: "request_bill" }) });
const half = Math.round(Number(order.total) * 50) / 100;
const sale = await request<{ payments: unknown[] }>("/api/payments", { method: "POST", body: JSON.stringify({ idempotencyKey: crypto.randomUUID(), orderId: order.id, payments: [{ method: "CASH", amount: half, receivedAmount: half }, { method: "YAPE", amount: Number(order.total) - half, reference: "E2E" }] }) });
const finalZones = await request<Array<{ tables: Array<{ id: string; status: string }> }>>("/api/tables");
const finalTable = finalZones.flatMap(zone => zone.tables).find(item => item.id === table.id);
const audits = await request<unknown[]>("/api/audit");
if (finalTable?.status !== "FREE") throw new Error("The table was not released after payment.");
if (sale.payments.length !== 2) throw new Error("Mixed payment was not persisted.");

const reservation = await request<{ id: string }>("/api/reservations", { method: "POST", body: JSON.stringify({ customerName: "Reserva E2E", phone: "999888777", partySize: 3, reservedFor: new Date(Date.now() + 86_400_000).toISOString() }) });
await request(`/api/reservations/${reservation.id}`, { method: "PATCH", body: JSON.stringify({ status: "CONFIRMED" }) });
const external = await request<{ id: string }>("/api/external-orders", { method: "POST", body: JSON.stringify({ idempotencyKey: crypto.randomUUID(), type: "TAKEAWAY", customerName: "Recojo E2E", customerPhone: "999111222", items: [{ productId: lemonade.id, quantity: 1 }] }) });
const externalOrders = await request<Array<{ id: string }>>("/api/external-orders");
if (!externalOrders.some(item => item.id === external.id)) throw new Error("External order was not persisted.");

const dashboard = await request<{ sales: { count: number }; kitchen: { completed: number } }>("/api/dashboard?range=today");
if (!dashboard.sales.count || !dashboard.kitchen.completed) throw new Error("Dashboard did not include completed sales and kitchen activity.");
const profile = await request<{ firstName: string; lastName: string; avatarUrl: string | null; email: string; roles: string[] }>("/api/profile");
await request("/api/profile", { method: "PATCH", body: JSON.stringify({ firstName: profile.firstName, lastName: profile.lastName, avatarUrl: profile.avatarUrl }) });
const customer = await request<{ id: string }>("/api/customers", { method: "POST", body: JSON.stringify({ name: "Cliente E2E", phone: null, email: null }) });
if (!(await request<Array<{ id: string }>>("/api/customers")).some(row => row.id === customer.id)) throw new Error("Customer directory is incomplete.");
await request("/api/auth/unified-login", { method: "POST", body: JSON.stringify({ email: "cocina@rinconcito.pe", password }) });
const kitchenDashboard = await request<{ sales: unknown; inventory: unknown; kitchen: unknown }>("/api/dashboard?range=today");
if (kitchenDashboard.sales !== null || kitchenDashboard.inventory !== null || !kitchenDashboard.kitchen) throw new Error("Dashboard exposed restricted financial/inventory data.");
await request("/api/orders?view=kitchen");
await request("/api/auth/unified-login", { method: "POST", body: JSON.stringify({ email: "mesero@rinconcito.pe", password }) });
const waiterDashboard = await request<{ sales: unknown; tables: unknown; inventory: unknown }>("/api/dashboard?range=week");
if (waiterDashboard.sales !== null || waiterDashboard.inventory !== null || !waiterDashboard.tables) throw new Error("Waiter dashboard permissions are incorrect.");
await request("/api/reservations");

console.info(JSON.stringify({ user: login.name, table: table.number, order: order.number, total: order.total, payments: sale.payments.length, finalTableStatus: finalTable.status, reservation: "CONFIRMED", externalOrder: "SENT", auditEvents: audits.length }, null, 2));
