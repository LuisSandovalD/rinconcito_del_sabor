"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cloud, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client-api";
import { Button, Skeleton } from "@/components/ui";

type SyncState = {
  mode: "lan" | "cloud"; status: string; canSync: boolean;
  lastSuccess?: string; uploaded?: number; downloaded?: number; pendingCount?: number | null;
  conflicts?: string[]; message?: string; requested?: boolean;
};
const labels: Record<string, string> = {
  cloud: "Base central", unconfigured: "Sin configurar", pending: "Pendiente de sincronización",
  synced: "Sincronizado", syncing: "Sincronizando…", conflict: "Requiere revisión"
};
function useSyncStatus() {
  return useQuery({ queryKey: ["sync-status"], queryFn: () => api<SyncState>("/api/sync/status"), refetchInterval: 5000, networkMode: "always" });
}
export function SyncIndicator() {
  const { data, isError } = useSyncStatus();
  if (isError) return <span className="text-xs text-neutral-500">Estado no disponible</span>;
  if (!data || data.mode !== "lan") return null;
  return <span title={data.message ?? labels[data.status]} className="flex items-center gap-1 text-xs text-neutral-500"><Cloud size={14} /><span className="hidden md:inline">{labels[data.status] ?? data.status}</span></span>;
}
export function SyncPanel() {
  const query = useSyncStatus();
  const client = useQueryClient();
  const action = useMutation({
    mutationFn: () => api<{ requested: boolean }>("/api/sync/run", { method: "POST" }),
    onSuccess: () => { toast.success("Solicitud registrada. El servidor iniciará la sincronización."); void client.invalidateQueries({ queryKey: ["sync-status"] }); },
    onError: error => toast.error(error.message)
  });
  const data = query.data;
  return <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="flex items-center gap-2 text-sm font-semibold"><Cloud size={18} /> Sincronización con la nube</h2>
      {data ? <p className="mt-1 text-sm text-neutral-500">{labels[data.status] ?? data.status}</p> : query.isError ? <p className="text-sm">No se pudo consultar el estado.</p> : <Skeleton className="mt-2 h-4 w-40" />}</div>
      {data?.canSync && <Button variant="outline" loading={action.isPending} disabled={data.status === "syncing" || data.requested} onClick={() => action.mutate()}><RefreshCw size={15} />Sincronizar ahora</Button>}
    </div>
    {data?.mode === "lan" && <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4 text-sm">
      <div><span className="block text-xs text-neutral-500">Última sincronización confirmada</span>{data.lastSuccess ? new Date(data.lastSuccess).toLocaleString("es-PE", { timeZone: "America/Lima" }) : "Todavía no realizada"}</div>
      <div><span className="block text-xs text-neutral-500">Registros subidos (última ejecución)</span>{data.uploaded ?? 0}</div>
      <div><span className="block text-xs text-neutral-500">Registros descargados (última ejecución)</span>{data.downloaded ?? 0}</div>
      <div><span className="block text-xs text-neutral-500">Cambios locales pendientes (última revisión)</span>{data.pendingCount ?? "Por comprobar"}</div>
    </div>}
    {data?.message && <p role="status" className="mt-3 text-sm text-neutral-500">{data.message}</p>}
    {!!data?.conflicts?.length && <p className="mt-2 text-sm">Tablas en revisión: {data.conflicts.join(", ")}. No se descartaron los cambios.</p>}
    {data?.mode === "cloud" && <p className="mt-2 text-xs text-neutral-500">El servidor de red local comparte los cambios con esta base central. La operación sin Internet requiere conectarse a la red del restaurante.</p>}
  </section>;
}
