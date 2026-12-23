"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, Check, ChefHat, ClipboardList, Clock3 } from "lucide-react";
import { toast } from "sonner";
import { ModuleLoading } from "@/components/loading/module-loading";
import { QueryError } from "@/components/module-states";
import { matchesSearch } from "@/lib/search";
import { tableStatusLabels } from "@/components/tables/table-card";
import { api, elapsed, money } from "@/lib/client-api";
import { Badge, Button, EmptyState, Input, Pagination, PageHeader } from "@/components/ui";

type Order = { id: string; number: number; status: string; total: string; sentAt?: string; table?: { number: number; zone: { name: string } } | null; waiter?: { firstName: string } | null; items: Array<{ id: string; productName: string; quantity: number; status: string }> };

export default function OrdersPage() {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const { data: session } = useQuery({ queryKey: ["session"], queryFn: () => api<{ permissions: string[] }>("/api/auth/session") });
  const canUpdate = session?.permissions.includes("orders.update") ?? false;

  const { data = [], isLoading, isError, refetch } = useQuery({ queryKey: ["orders", "active"], queryFn: () => api<Order[]>("/api/orders") });

  const mutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) => api(`/api/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ action }) }),
    onSuccess: () => { toast.success("Pedido actualizado."); void client.invalidateQueries({ queryKey: ["orders"] }); },
    onError: error => toast.error(error.message)
  });

  if (isError) return <div className="space-y-4"><PageHeader title="Pedidos activos" /><QueryError retry={() => { void refetch(); }} /></div>;

  if (isLoading) return <ModuleLoading module="orders" />;

  const filtered = data.filter(order => (status === "all" || order.status === status) && matchesSearch(search, order.number, order.table?.number, order.waiter?.firstName, ...order.items.map(item => item.productName)));
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="SEGUIMIENTO" title="Pedidos activos" description="Seguimiento de pedidos desde cocina hasta la entrega." />

      <div className="flex flex-wrap gap-3"><Input className="max-w-sm" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} placeholder="Buscar pedido, mesa, mesero o plato..." /><select aria-label="Estado" className="rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}><option value="all">Todos los estados</option>{[...new Set(data.map(order => order.status))].map(value => <option key={value} value={value}>{tableStatusLabels[value] ?? value}</option>)}</select></div>
      {filtered.length ? <>
        <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visible.map(order => {
            const readyCount = order.items.filter(item => ["READY", "DELIVERED"].includes(item.status)).length;
            const progress = Math.round(readyCount / Math.max(order.items.length, 1) * 100);

            return (
              <article key={order.id} className="motion-surface overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
                <header className="flex items-start justify-between gap-3 border-b border-neutral-100 px-4 py-3 dark:border-neutral-800">
                  <div><span className="text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-400">{order.table ? `Mesa ${String(order.table.number).padStart(2, "0")}` : "Para llevar"}</span><h3 className="mt-0.5 text-sm font-semibold text-neutral-900 dark:text-white">Pedido #{order.number}</h3></div>
                  <Badge tone={order.status === "READY" ? "success" : order.status === "PENDING_PAYMENT" ? "warning" : "neutral"} className="rounded-md px-2 py-0 text-[10px]">{tableStatusLabels[order.status] ?? order.status}</Badge>
                </header>

                <div className="px-4 py-3">
                  <div className="flex items-center gap-4 text-xs text-neutral-400"><span className="flex items-center gap-1.5"><Clock3 size={13} />{order.sentAt ? `${elapsed(order.sentAt)} min` : "Nuevo"}</span><span className="flex items-center gap-1.5"><ChefHat size={13} />{readyCount}/{order.items.length} listos</span><span className="ml-auto">{order.waiter?.firstName ?? "Equipo"}</span></div>

                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800"><div className="motion-progress h-full rounded-full bg-neutral-500 dark:bg-neutral-400 transition-all" style={{ width: `${progress}%` }} /></div>

                  <div className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
                    {order.items.map(item => {
                      const ready = ["READY", "DELIVERED"].includes(item.status);
                      return <div key={item.id} className="flex items-center gap-2 py-2 text-sm"><span className="min-w-6 font-medium text-neutral-500">{item.quantity}×</span><span className={`flex-1 truncate ${ready ? "line-through text-neutral-400" : "text-neutral-700 dark:text-neutral-300"}`}>{item.productName}</span>{ready && <Check size={13} className="text-neutral-400" />}</div>;
                    })}
                  </div>
                </div>

                <footer className="flex items-center justify-between border-t border-neutral-100 px-4 py-3 dark:border-neutral-800">
                  <strong className="text-base font-semibold text-neutral-900 dark:text-white">{money(order.total)}</strong>
                  {canUpdate && order.status === "READY" && <Button disabled={mutation.isPending} onClick={() => mutation.mutate({ id: order.id, action: "deliver" })} className="h-8 gap-1.5 rounded-lg px-3 text-xs"><Check size={13} />Entregar</Button>}
                  {canUpdate && order.status === "DELIVERED" && <Button variant="outline" disabled={mutation.isPending} onClick={() => mutation.mutate({ id: order.id, action: "request_bill" })} className="h-8 gap-1.5 rounded-lg px-3 text-xs"><BellRing size={13} />Solicitar cuenta</Button>}
                </footer>
              </article>
            );
          })}
        </section>

        <div className="border-t border-neutral-200 pt-2 dark:border-neutral-800"><Pagination page={safePage} totalPages={totalPages} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} /></div>
      </> : <EmptyState icon={<ClipboardList />} title="No hay pedidos en esta selección" detail="Prueba otra búsqueda o estado." />}
    </div>
  );
}