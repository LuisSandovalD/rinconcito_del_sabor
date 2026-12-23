import { EmptyState } from "@/components/ui";
import { BarChart3 } from "lucide-react";

export type ChartPoint = { label: string; value: number };

export function DashboardPanel({ title, children, detail }: { title: string; children: React.ReactNode; detail?: string }) {
  return <article className="motion-surface min-w-0 rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"><header className="border-b border-neutral-100 px-5 py-4 dark:border-neutral-800"><h2 className="text-lg font-semibold">{title}</h2>{detail && <p className="mt-1 text-sm text-neutral-500">{detail}</p>}</header><div className="p-5">{children}</div></article>;
}

export function Ranking({ points, format = String }: { points: ChartPoint[]; format?: (value: number) => string }) {
  const max = Math.max(1, ...points.map(point => point.value));
  if (!points.some(point => point.value)) return <EmptyState icon={<BarChart3 />} title="Sin actividad" detail="No hay registros para este periodo." />;
  return <div className="space-y-4">{points.map(point => <div key={point.label}><div className="mb-1.5 flex justify-between gap-3 text-sm"><span>{point.label}</span><strong>{format(point.value)}</strong></div><div className="h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800"><div className="motion-bar-x motion-progress h-full rounded-full bg-neutral-600 dark:bg-neutral-400" style={{ width: `${point.value / max * 100}%` }} /></div></div>)}</div>;
}

export function TrendChart({ points, format = String }: { points: ChartPoint[]; format?: (value: number) => string }) {
  const max = Math.max(1, ...points.map(point => point.value));
  if (!points.some(point => point.value)) return <EmptyState icon={<BarChart3 />} title="Sin actividad" detail="No hay registros para este periodo." />;
  return <div className="min-w-0"><div className="mb-3 flex justify-between text-xs text-neutral-500"><span>Máximo: {format(max)}</span><span>Total: {format(points.reduce((sum, point) => sum + point.value, 0))}</span></div><div className="flex h-44 items-end gap-1 border-b border-neutral-200 dark:border-neutral-700" role="img" aria-label={points.map(point => `${point.label}: ${format(point.value)}`).join(", ")}>{points.map((point, index) => <div key={index} title={`${point.label}: ${format(point.value)}`} className="group relative flex h-full min-w-0 flex-1 items-end"><div className="motion-bar-y w-full rounded-t-sm bg-neutral-600 transition-colors group-hover:bg-neutral-950 dark:bg-neutral-400 dark:group-hover:bg-white" style={{ height: `${Math.max(point.value ? 2 : 0, point.value / max * 100)}%` }} /></div>)}</div><div className="mt-2 flex justify-between text-xs text-neutral-500"><span>{points[0]?.label}</span><span>{points[Math.floor(points.length / 2)]?.label}</span><span>{points.at(-1)?.label}</span></div></div>;
}
