import { Button, Skeleton } from "@/components/ui";

export function QueryError({ retry }: { retry: () => void }) {
  return <div role="alert" className="rounded-xl border border-neutral-200 bg-white p-6 text-center dark:border-neutral-800 dark:bg-neutral-900"><p className="font-medium">No se pudo cargar la información.</p><p className="my-2 text-sm text-neutral-500">Comprueba tu conexión e inténtalo de nuevo.</p><Button variant="outline" onClick={retry}>Reintentar</Button></div>;
}

export function KitchenSkeleton() {
  return <div aria-busy="true" aria-label="Cargando comandas" className="dark grid gap-2 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-900 p-3"><Skeleton className="h-4 w-24" /><Skeleton className="h-9 w-28" /><Skeleton className="h-2 w-full" />{Array.from({ length: 4 }, (_, n) => <Skeleton key={n} className="h-12 w-full" />)}<Skeleton className="h-8 w-28" /></div>)}</div>;
}

export function KitchenPageSkeleton() {
  return <main role="status" aria-label="Cargando cocina" aria-busy="true" className="dark min-h-dvh bg-neutral-950 text-white"><div className="border-b border-neutral-800 p-3"><div className="flex items-center gap-4"><Skeleton className="h-8 w-24" /><Skeleton className="h-4 w-36" /></div><div className="mt-3 flex justify-end gap-2"><Skeleton className="size-10" /><Skeleton className="size-10" /><Skeleton className="h-10 w-20" /></div><div className="mt-2 flex gap-2"><Skeleton className="h-8 w-20" /><Skeleton className="h-8 w-24" /></div></div><div className="p-2"><KitchenSkeleton /></div></main>;
}
