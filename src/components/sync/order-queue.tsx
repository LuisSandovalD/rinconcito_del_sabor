"use client";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui";
import { api } from "@/lib/client-api";
import { tableStatusLabels } from "@/components/tables/table-card";
import { confirmReviewedOrder, flushOrders, pendingOrders, queueError, type QueuedOrder, type PendingOrder } from "@/lib/offline/order-queue";

export function OrderQueue({ scope, allowed }: { scope: string; allowed: boolean }) {
  const client = useQueryClient();
  const [pending, setPending] = useState<PendingOrder[]>([]);
  const [error, setError] = useState("");
  const [review, setReview] = useState<{ row: PendingOrder; table: { id: string; number: number; status: string; version: number } } | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const actionRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    if (!allowed || !scope) return;
    let active = true;
    const refresh = async () => { if (active) setPending(await pendingOrders(scope)); };
    const run = async () => {
      if (running.current || !active) return;
      running.current = true;
      setBusy(true);
      try {
        const rows = await pendingOrders(scope);
        if (!rows.length) { if (active) setError(""); return; }
        const count = await flushOrders(scope);
        if (count && active) {
          toast.success(`${count} pedido(s) confirmado(s) por el servidor.`);
          void client.invalidateQueries();
        }
        if (active) setError("");
      } catch (err) { if (active) setError(queueError(err)); }
      finally {
        running.current = false;
        if (active) { setBusy(false); await refresh().catch(() => {}); }
      }
    };
    actionRef.current = run;
    const changed = () => { void refresh().catch(() => {}); };
    const online = () => { void run(); };
    window.addEventListener("rinconcito-order-queue", changed);
    window.addEventListener("online", online);
    const timer = setInterval(online, 20_000);
    void run();
    return () => {
      active = false;
      actionRef.current = async () => {};
      clearInterval(timer);
      window.removeEventListener("rinconcito-order-queue", changed);
      window.removeEventListener("online", online);
    };
  }, [scope, allowed, client]);
  const openReview = async (row: PendingOrder) => {
    setReviewing(true);
    try {
      const order = row.value as QueuedOrder;
      const zones = await api<{ tables: { id: string; number: number; version: number; status: string }[] }[]>("/api/tables");
      const table = zones.flatMap(zone => zone.tables).find(table => table.id === order.tableId);
      if (!table) throw new Error("La mesa ya no está disponible.");
      setReview({ row, table });
    } catch (err) { toast.error(queueError(err)); }
    finally { setReviewing(false); }
  };
  const confirm = async () => {
    if (!review) return;
    setReviewing(true);
    try {
      await confirmReviewedOrder(scope, review.row, review.table.version);
      setPending(await pendingOrders(scope));
      setReview(null);
      setError("");
      void client.invalidateQueries();
      toast.success("Pedido revisado y confirmado por el servidor.");
    } catch (err) { toast.error(queueError(err)); }
    finally { setReviewing(false); }
  };
  if (!allowed || (!pending.length && !review)) return null;
  return <aside className="rounded-lg border border-neutral-300 bg-white p-3 text-sm text-neutral-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" role="status">
    <div className="flex flex-wrap items-center justify-between gap-2"><strong>{pending.length} pedido(s) pendiente(s) del dispositivo</strong><Button variant="outline" size="sm" loading={busy} onClick={() => void actionRef.current()}>Reintentar envío</Button></div>
    <p className="text-xs mt-1">No se consideran enviados a cocina hasta que el servidor los confirme. Si existe un conflicto, conserva el pedido y consulta al administrador.</p>
    {error && <p className="mt-2 text-xs">{error}</p>}
    <details className="mt-2"><summary className="cursor-pointer text-xs">Ver pedidos pendientes</summary>
      <ul className="mt-2 space-y-1">{pending.map(row => { const order = row.value as QueuedOrder; return <li key={row.operationId} className="flex flex-wrap items-center justify-between gap-2 text-xs"><span>{new Date(row.createdAt).toLocaleString("es-PE")} · Mesa {order.display?.tableNumber ?? "pendiente"} · {order.items.reduce((sum, item) => sum + item.quantity, 0)} productos · Ref. {row.id.slice(0, 8)}</span><Button variant="ghost" size="sm" disabled={busy || reviewing} onClick={() => void openReview(row)}>Revisar</Button></li>; })}</ul>
    </details>
    <Dialog open={Boolean(review)} onOpenChange={open => { if (!open && !reviewing) setReview(null); }}>
      {review && <DialogContent>
        <DialogHeader><DialogTitle>Revisar pedido pendiente</DialogTitle><DialogDescription>Comprueba que esta mesa sigue correspondiendo a los mismos clientes. El identificador original evita duplicar un pedido ya confirmado.</DialogDescription></DialogHeader>
        <p className="text-sm">Mesa {review.table.number} · Estado actual: {tableStatusLabels[review.table.status] ?? review.table.status}</p>
        <ul className="space-y-1 text-sm">{((review.row.value as QueuedOrder).display?.items ?? (review.row.value as QueuedOrder).items.map(item => ({ name: item.productId, quantity: item.quantity }))).map((item, index) => <li key={index}>{item.quantity} × {item.name}</li>)}</ul>
        <DialogFooter><Button variant="outline" disabled={reviewing} onClick={() => setReview(null)}>Conservar pendiente</Button><Button loading={reviewing} onClick={() => void confirm()}>Confirmar y enviar</Button></DialogFooter>
      </DialogContent>}
    </Dialog>
  </aside>;
}
