"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ChefHat, CircleDollarSign, ReceiptText, TableProperties, Clock3, PackageOpen } from "lucide-react";
import { api, money, shortTime } from "@/lib/client-api";
import { Badge, Button, PageHeader, StatCard } from "@/components/ui";
import { DashboardPanel, Ranking, TrendChart, type ChartPoint } from "@/components/dashboard/charts";
import { dashboardAccess } from "@/lib/dashboard";
import type { PermissionCode } from "@/lib/permissions";
import { ModuleContentSkeleton } from "@/components/loading/module-loading";
import { QueryError } from "@/components/module-states";

type Dashboard = { name: string; range: { from: string; to: string }; sales: { total: number; count: number; average: number; series: ChartPoint[]; top: ChartPoint[] } | null; tables: { total: number; free: number; statuses: ChartPoint[] } | null; kitchen: { pending: number; ready: number; delayed: number; completed: number; average: number | null } | null; orders: { count: number; series: ChartPoint[]; statuses: ChartPoint[]; recent: Array<{ id: string; number: number; status: string; openedAt: string; table: { number: number } | null }> } | null; cash: { waiting: number } | null; inventory: { count: number; names: string[] } | null };
const labels: Record<string, string> = { FREE: "Disponible", BLOCKED: "Bloqueada", TO_CLEAN: "Por limpiar", WAITING_ORDER: "Esperando pedido", CONFIRMED: "Confirmado", RESERVED: "Reservada", OCCUPIED: "Ocupada", NEW: "Nuevo", SENT: "Enviado", RECEIVED: "Recibido", PREPARING: "Preparando", PARTIALLY_READY: "Parcialmente listo", READY: "Listo", DELIVERED: "Entregado", PENDING_PAYMENT: "Por cobrar", PAID: "Pagado", CANCELLED: "Cancelado", VOIDED: "Anulado", WAITING_DELIVERY: "Por entregar", WAITING_BILL: "Por cobrar" };
const translated = (points: ChartPoint[]) => points.map(point => ({ ...point, label: labels[point.label] ?? point.label }));

export default function DashboardPage() {
  const [period, setPeriod] = useState("today");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [range, setRange] = useState("range=today");
  const { data: session } = useQuery({ queryKey: ["session"], queryFn: () => api<{ permissions: PermissionCode[] }>("/api/auth/session") });
  const access = session ? dashboardAccess(session.permissions) : undefined;
  const skeletonStats = access ? Number(access.sales) * 2 + Number(access.orders) + Number(access.tables) + Number(access.kitchen) * 2 + Number(access.cash) + Number(access.inventory) : 4;
  const skeletonCharts = access ? Number(access.sales) * 2 + Number(access.orders) * 3 + Number(access.tables) + Number(access.inventory) : 4;
  const { data, isLoading, isError, refetch, isFetching } = useQuery({ queryKey: ["dashboard", range], queryFn: ({ signal }) => api<Dashboard>(`/api/dashboard?${range}`, { signal }), refetchInterval: 15_000 });
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Lima" }).format(new Date());
  const filter = <form className="flex flex-wrap items-end gap-2" onSubmit={event => { event.preventDefault(); setRange(new URLSearchParams({ range: "custom", from, to }).toString()); }}><label className="text-sm">Periodo<select className="mt-1 block rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700" value={period} onChange={event => { setPeriod(event.target.value); if (event.target.value !== "custom") setRange(`range=${event.target.value}`); }}><option value="today">Hoy</option><option value="week">Últimos 7 días</option><option value="month">Últimos 30 días</option><option value="year">Últimos 365 días</option><option value="custom">Personalizado</option></select></label>{period === "custom" && <><label className="text-sm">Desde<input type="date" required max={to || today} value={from} onChange={e => setFrom(e.target.value)} className="mt-1 block rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700" /></label><label className="text-sm">Hasta<input type="date" required min={from} max={today} value={to} onChange={e => setTo(e.target.value)} className="mt-1 block rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700" /></label><Button type="submit">Aplicar</Button></>}</form>;
  return <div className="space-y-5">
    <PageHeader title={data ? `Hola, ${data.name}` : "Resumen operativo"} description="Indicadores según tus permisos. Horario de Lima." action={filter} />
    {isError ? <QueryError retry={() => void refetch()} /> : isLoading || !data ? <ModuleContentSkeleton module="dashboard" stats={skeletonStats} charts={skeletonCharts} /> : <>
      <div className="flex flex-wrap justify-between gap-2 text-sm text-neutral-500"><span>{data.range.from} — {data.range.to}</span><span aria-live="polite">{isFetching ? "Actualizando…" : "Actualización automática"}</span></div>
      {data.kitchen && data.kitchen.delayed > 0 && <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"><AlertTriangle size={18} />{data.kitchen.delayed} pedidos superan los 20 minutos. <a className="ml-auto underline" href="/kitchen">Abrir cocina</a></div>}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {data.sales && <><StatCard prominent icon={<CircleDollarSign size={18} />} label="Ventas netas (periodo)" value={money(data.sales.total)} /><StatCard prominent label="Ticket promedio" value={money(data.sales.average)} detail={`${data.sales.count} ventas no anuladas`} /></>}
        {data.orders && <StatCard prominent icon={<ReceiptText size={18} />} label="Pedidos (periodo)" value={data.orders.count} />}
        {data.tables && <StatCard prominent icon={<TableProperties size={18} />} label="Mesas no disponibles (ahora)" value={`${data.tables.total - data.tables.free}/${data.tables.total}`} detail={`${data.tables.free} disponibles`} progress={(data.tables.total - data.tables.free) / Math.max(data.tables.total, 1) * 100} />}
        {data.kitchen && <><StatCard prominent icon={<ChefHat size={18} />} label="En cocina (ahora)" value={data.kitchen.pending} detail={`${data.kitchen.ready} listos · ${data.kitchen.delayed} demorados`} /><StatCard prominent icon={<Clock3 size={18} />} label="Tiempo medio (periodo)" value={data.kitchen.average === null ? "—" : `${data.kitchen.average.toFixed(1)} min`} detail={`${data.kitchen.completed} pedidos preparados`} /></>}
        {data.cash && <StatCard prominent label="Por cobrar (ahora)" value={data.cash.waiting} />}
        {data.inventory && <StatCard prominent icon={<PackageOpen size={18} />} label="Insumos bajo mínimo (ahora)" value={data.inventory.count} warning={data.inventory.count > 0} />}
      </section>
      <section className="grid gap-4 xl:grid-cols-2">
        {data.sales && <><DashboardPanel title="Evolución de ventas" detail="Importes de ventas no anuladas"><TrendChart points={data.sales.series} format={money} /></DashboardPanel><DashboardPanel title="Platos más vendidos" detail="Unidades en ventas no anuladas"><Ranking points={data.sales.top} /></DashboardPanel></>}
        {data.orders && <><DashboardPanel title="Evolución de pedidos"><TrendChart points={data.orders.series} /></DashboardPanel><DashboardPanel title="Pedidos por estado"><Ranking points={translated(data.orders.statuses)} /></DashboardPanel><DashboardPanel title="Últimos pedidos"><div className="divide-y divide-neutral-100 dark:divide-neutral-800">{data.orders.recent.map(order => <div key={order.id} className="flex flex-wrap items-center gap-2 py-3 text-sm"><strong>#{order.number}</strong><span className="flex-1">{order.table ? `Mesa ${order.table.number}` : "Pedido externo"}</span><span className="text-neutral-500">{shortTime(order.openedAt)}</span><Badge>{labels[order.status] ?? order.status}</Badge></div>)}{!data.orders.recent.length && <p className="text-neutral-500">Sin pedidos en el periodo.</p>}</div></DashboardPanel></>}
        {data.tables && <DashboardPanel title="Disponibilidad del salón" detail="Estado actual, independiente del periodo"><Ranking points={translated(data.tables.statuses)} /></DashboardPanel>}
        {data.inventory && <DashboardPanel title="Alertas de inventario">{data.inventory.names.length ? <ul className="space-y-2">{data.inventory.names.map(name => <li key={name} className="border-b border-neutral-100 py-2 dark:border-neutral-800">{name}</li>)}</ul> : <p className="text-neutral-500">No hay insumos bajo su mínimo.</p>}</DashboardPanel>}
      </section>
      {!data.sales && !data.orders && !data.tables && !data.kitchen && !data.cash && !data.inventory && <p>No tienes indicadores asignados. Consulta con administración.</p>}
    </>}
  </div>;
}
