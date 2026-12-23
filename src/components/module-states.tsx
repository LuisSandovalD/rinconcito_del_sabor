import { Button, Skeleton } from "@/components/ui";

export function QueryError({ retry }: { retry: () => void }) {
  return <div role="alert" className="rounded-xl border border-neutral-200 bg-white p-6 text-center dark:border-neutral-800 dark:bg-neutral-900"><p className="font-medium">No se pudo cargar la información.</p><p className="my-2 text-sm text-neutral-500">Comprueba tu conexión e inténtalo de nuevo.</p><Button variant="outline" onClick={retry}>Reintentar</Button></div>;
}

export function ModuleSkeleton({ stats = 0, layout = "table", columns = 5 }: { stats?: number; layout?: "table" | "cards" | "products" | "dashboard" | "form"; columns?: number }) {
  return <div aria-busy="true" aria-label="Cargando información" className="space-y-4">
    {!!stats && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: stats }, (_, i) => <div key={i} className="space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800"><Skeleton className="h-4 w-28" /><Skeleton className="h-7 w-20" /><Skeleton className="h-3 w-36" /></div>)}</div>}
    <div className="flex gap-3"><Skeleton className="h-10 w-52" /><Skeleton className="h-10 w-28" /></div>
    {layout === "table" ? <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">{Array.from({ length: 9 }, (_, i) => <div key={i} className="grid gap-3 border-b border-neutral-100 p-4 dark:border-neutral-800" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>{Array.from({ length: columns }, (_, j) => <Skeleton key={j} className="h-4 w-full" />)}</div>)}</div> : <div className={layout === "form" || layout === "dashboard" ? "grid gap-4 xl:grid-cols-2" : "grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"}>{Array.from({ length: layout === "form" ? 2 : layout === "dashboard" ? 4 : 8 }, (_, i) => <div key={i} className="space-y-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">{layout === "products" && <Skeleton className="aspect-[4/3] w-full" />}<Skeleton className="h-5 w-2/3" /><Skeleton className={layout === "dashboard" ? "h-44 w-full" : layout === "form" ? "h-10 w-full" : "h-8 w-1/2"} /><Skeleton className="h-4 w-full" /><Skeleton className="h-8 w-28" /></div>)}</div>}
  </div>;
}

export function KitchenSkeleton() {
  return <div aria-busy="true" aria-label="Cargando comandas" className="grid gap-2 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-900 p-3"><Skeleton className="h-4 w-24" /><Skeleton className="h-9 w-28" /><Skeleton className="h-2 w-full" />{Array.from({ length: 4 }, (_, n) => <Skeleton key={n} className="h-12 w-full" />)}<Skeleton className="h-8 w-28" /></div>)}</div>;
}
