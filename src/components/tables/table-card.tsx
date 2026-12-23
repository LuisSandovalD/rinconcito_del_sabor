import { ArrowRight, Clock3, Users, Utensils } from "lucide-react";
import { Badge } from "@/components/ui";
import { money } from "@/lib/client-api";

export const tableStatusLabels: Record<string, string> = { FREE: "Disponible", BLOCKED: "Bloqueada", TO_CLEAN: "Por limpiar", WAITING_ORDER: "Esperando pedido", CONFIRMED: "Confirmado", RESERVED: "Reservada", NEW: "Por autorizar", SENT: "En cocina", RECEIVED: "Recibido", PREPARING: "Preparando", PARTIALLY_READY: "Parcialmente listo", READY: "Listo para entregar", WAITING_DELIVERY: "Esperando entrega", WAITING_BILL: "Solicitó cuenta", PENDING_PAYMENT: "Pendiente de pago", OCCUPIED: "Ocupada", DELIVERED: "Entregado", PAID: "Pagado", CANCELLED: "Cancelado", VOIDED: "Anulado" };
type TableCardData = { number: number; capacity: number; status: string; orders: Array<{ number: number; total: string; waiter?: { firstName: string } | null; items: Array<{ status: string; quantity: number }> }>; tableSessions: Array<{ openedAt: string; guestCount: number }> };

export function TableCard({ table, now, onOpen }: { table: TableCardData; now: number; onOpen: () => void }) {
  const order = table.orders[0];
  const session = table.tableSessions[0];
  const free = table.status === "FREE";
  const ready = order?.items.filter(item => ["READY", "DELIVERED"].includes(item.status)).length ?? 0;
  const count = order?.items.length ?? 0;
  return <button type="button" onClick={onOpen} className="group flex min-h-48 flex-col rounded-xl border border-neutral-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-neutral-500 hover:shadow-sm focus-visible:outline-2 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-500">
    <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5 text-sm text-neutral-500"><Utensils size={15} />Mesa</span><Badge tone={free ? "neutral" : table.status === "READY" ? "success" : table.status === "PENDING_PAYMENT" || table.status === "WAITING_BILL" ? "warning" : "neutral"}>{tableStatusLabels[table.status] ?? table.status}</Badge></div>
    <div className="mt-3 flex items-center justify-between"><strong className="text-4xl font-semibold tracking-tight">{String(table.number).padStart(2, "0")}</strong><div className="space-y-1 text-right text-sm text-neutral-500"><span className="flex items-center justify-end gap-1"><Users size={14} />{session ? `${session.guestCount}/${table.capacity}` : `${table.capacity} plazas`}</span>{session && <span className="flex items-center justify-end gap-1"><Clock3 size={14} />{Math.max(0, Math.floor((now - Date.parse(session.openedAt)) / 60_000))} min</span>}</div></div>
    {order && <div className="mt-3 space-y-1.5"><div className="flex justify-between text-sm"><span className="text-neutral-500">#{order.number} · {order.waiter?.firstName ?? "Equipo"}</span><strong>{money(order.total)}</strong></div>{count > 0 && <><div className="h-1.5 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800"><div className="motion-progress h-full rounded-full bg-neutral-600 dark:bg-neutral-400" style={{ width: `${ready / count * 100}%` }} /></div><span className="text-xs text-neutral-500">{ready} de {count} platos listos</span></>}</div>}
    <div className="mt-auto flex items-center justify-between border-t border-neutral-100 pt-3 text-sm font-medium dark:border-neutral-800">{free ? "Atender mesa" : "Ver atención"}<ArrowRight size={16} className="text-neutral-500 transition group-hover:translate-x-1" /></div>
  </button>;
}
