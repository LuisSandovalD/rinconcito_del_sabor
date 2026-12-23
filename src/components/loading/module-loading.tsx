import { PageHeader, Skeleton, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui";
import { cn } from "@/lib/utils";

const panel = "rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900";
const repeat = (length: number) => Array.from({ length }, (_, index) => index);

function HeaderAction() { return <Skeleton className="h-9 w-32 rounded-lg" />; }
function Lines({ count = 2 }: { count?: number }) { return <div className="space-y-2"><Skeleton className="h-4 w-3/4" />{repeat(count - 1).map(i => <Skeleton key={i} className="h-3 w-1/2" />)}</div>; }
function Filters({ tabs = 0, search = true }: { tabs?: number; search?: boolean }) { return <div className="flex flex-wrap items-center gap-2">{search && <Skeleton className="h-9 w-full max-w-sm rounded-lg" />}{repeat(tabs).map(i => <Skeleton key={i} className="h-8 w-20 rounded-md" />)}</div>; }
function Stats({ count, grid = "sm:grid-cols-3" }: { count: number; grid?: string }) { return <div className={cn("grid gap-3", grid)}>{repeat(count).map(i => <div key={i} className={cn(panel, "space-y-3 px-4 py-3")}><Skeleton className="h-3 w-24" /><Skeleton className="h-6 w-28" /><Skeleton className="h-3 w-2/3" /></div>)}</div>; }
function PaginationSkeleton() { return <div className="flex items-center justify-between gap-3 px-4 py-3"><Skeleton className="h-3 w-28" /><div className="flex gap-2">{repeat(3).map(i => <Skeleton key={i} className="size-8 rounded-md" />)}</div></div>; }
function TableSkeleton({ columns, rows = 7 }: { columns: string[]; rows?: number }) {
  return <section className={cn(panel, "overflow-hidden")}><Table><TableHeader><TableRow>{columns.map((heading, i) => <TableHead key={i} className="h-10 whitespace-nowrap text-xs">{heading}</TableHead>)}</TableRow></TableHeader>
    <TableBody>{repeat(rows).map(i => <TableRow key={i}>{columns.map((_, j) => <TableCell key={j} className="py-3"><Skeleton className={cn("h-4", j === 0 ? "w-3/4 min-w-20" : j === columns.length - 1 ? "w-12" : "w-2/3 min-w-14")} /></TableCell>)}</TableRow>)}</TableBody></Table><PaginationSkeleton /></section>;
}
function FormField() { return <div className="space-y-1.5"><Skeleton className="h-4 w-20" /><Skeleton className="h-10 w-full rounded-lg" /></div>; }
function FormHeading() { return <div className="flex items-center gap-3"><Skeleton className="size-10 rounded-lg" /><div className="flex-1 space-y-2"><Skeleton className="h-5 w-40" /><Skeleton className="h-3 w-2/3" /></div></div>; }
function FormActions() { return <div className="flex justify-end gap-2"><Skeleton className="h-10 w-24" /><Skeleton className="h-10 w-32" /></div>; }
function ChartSkeleton({ ranking = false }: { ranking?: boolean }) {
  return <article className={panel}><div className="space-y-2 border-b border-neutral-100 px-5 py-4 dark:border-neutral-800"><Skeleton className="h-5 w-40" /><Skeleton className="h-3 w-32" /></div><div className="p-5">{ranking ? <div className="space-y-4">{repeat(5).map(i => <div key={i} className="space-y-2"><div className="flex justify-between"><Skeleton className="h-3 w-28" /><Skeleton className="h-3 w-8" /></div><Skeleton className="h-2 rounded-full" style={{ width: `${92 - i * 13}%` }} /></div>)}</div> : <><div className="flex h-44 items-end gap-2 border-b border-neutral-200 dark:border-neutral-700">{repeat(12).map(i => <Skeleton key={i} className="flex-1 rounded-t-sm" style={{ height: `${[35, 60, 42, 90, 68, 83, 57, 100, 73, 50, 85, 64][i]}%` }} />)}</div><div className="mt-2 flex justify-between"><Skeleton className="h-3 w-10" /><Skeleton className="h-3 w-10" /><Skeleton className="h-3 w-10" /></div></>}</div></article>;
}
function ListSkeleton({ count = 5, detailed = false }: { count?: number; detailed?: boolean }) { return <div className={cn(panel, "overflow-hidden divide-y divide-neutral-100 dark:divide-neutral-800")}>{repeat(count).map(i => <article key={i} className={cn("flex items-center gap-3 p-4", detailed && "min-h-28")}><Skeleton className="size-10 shrink-0 rounded-lg" /><div className="min-w-0 flex-1 space-y-2"><Lines count={detailed ? 3 : 2} /></div><div className="flex shrink-0 flex-col items-end gap-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-8 w-20" /></div></article>)}</div>; }

export function ProductCardSkeleton({ publicMenu = false, compact = false, tableMenu = false }: { publicMenu?: boolean; compact?: boolean; tableMenu?: boolean }) {
  if (compact) return <article className={cn(panel, "flex items-center justify-between gap-3 px-3 py-3")}><div className="flex-1 space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/2" /></div><Skeleton className="h-4 w-14" /></article>;
  if (tableMenu) return <article className={cn(panel, "overflow-hidden")}><Skeleton className="aspect-[4/3] w-full rounded-none" /><div className="space-y-2 p-3"><Skeleton className="h-3 w-20" /><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-full" /></div><footer className="flex justify-between border-t border-neutral-100 px-3 py-2.5 dark:border-neutral-800"><Skeleton className="h-5 w-16" /><Skeleton className="size-8" /></footer></article>;
  return <article className={cn(panel, "overflow-hidden")}><Skeleton className={cn("w-full rounded-none", publicMenu ? "aspect-[16/10]" : "h-36")} /><div className={cn("space-y-3", publicMenu ? "p-4" : "p-3")}><Skeleton className="h-3 w-20" /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-2/3" /><div className="flex items-center justify-between pt-1"><Skeleton className="h-5 w-16" /><Skeleton className="h-4 w-12" /></div><div className="flex gap-2"><Skeleton className="h-8 flex-1" />{publicMenu && <Skeleton className="h-8 w-16" />}</div></div></article>;
}
export function ProductGridSkeleton({ compact = false, publicMenu = false, tableMenu = false, count = 8 }: { compact?: boolean; publicMenu?: boolean; tableMenu?: boolean; count?: number }) {
  return <div aria-busy="true" aria-label="Cargando productos" className={cn("grid gap-3", compact ? "sm:grid-cols-2" : tableMenu ? "mt-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" : publicMenu ? "gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4")}>{repeat(count).map(i => <ProductCardSkeleton key={i} compact={compact} publicMenu={publicMenu} tableMenu={tableMenu} />)}</div>;
}
function TableCardSkeleton() { return <article className={cn(panel, "flex min-h-48 flex-col p-4")}><div className="flex justify-between gap-2"><Skeleton className="h-4 w-12" /><Skeleton className="h-5 w-20 rounded-full" /></div><div className="mt-3 flex items-center justify-between"><Skeleton className="h-10 w-14" /><Skeleton className="h-4 w-16" /></div><div className="my-3 space-y-2"><Skeleton className="h-3 w-3/4" /><Skeleton className="h-1.5 w-full" /></div><div className="mt-auto flex justify-between border-t border-neutral-100 pt-3 dark:border-neutral-800"><Skeleton className="h-4 w-24" /><Skeleton className="size-4" /></div></article>; }
function OrdersGridSkeleton() { return <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{repeat(6).map(i => <article key={i} className={cn(panel, "overflow-hidden")}><div className="flex justify-between gap-3 border-b border-neutral-100 p-4 dark:border-neutral-800"><div className="flex-1"><Lines /></div><Skeleton className="h-5 w-20" /></div><div className="space-y-3 p-4"><Skeleton className="h-4 w-full" /><Skeleton className="h-1.5 w-full" />{repeat(4).map(j => <Skeleton key={j} className="h-8 w-full" />)}</div><div className="flex justify-between border-t border-neutral-100 p-4 dark:border-neutral-800"><Skeleton className="h-5 w-16" /><Skeleton className="h-8 w-24" /></div></article>)}</div>; }
function ProfileSkeleton() {
  return <div className="grid items-start gap-5 xl:grid-cols-[320px_minmax(0,1fr)]"><aside className={cn(panel, "space-y-5 p-6")}><div className="flex flex-col items-center gap-3"><Skeleton className="size-28 rounded-full" /><Skeleton className="h-6 w-40" /><Skeleton className="h-5 w-28" /><Skeleton className="h-5 w-20" /></div><Skeleton className="h-10 w-full" /><Skeleton className="h-3 w-40 mx-auto" /><div className="space-y-4 border-t border-neutral-100 pt-4 dark:border-neutral-800">{repeat(5).map(i => <Lines key={i} />)}</div></aside><div className="space-y-5">{["personal", "security"].map(kind => <section key={kind} className={cn(panel, "space-y-5 p-5 sm:p-6")}><FormHeading />{kind === "security" && <FormField />}<div className="grid gap-4 sm:grid-cols-2">{repeat(kind === "personal" ? 4 : 2).map(i => <FormField key={i} />)}</div><Skeleton className="h-10 w-full" /><FormActions /></section>)}<section className={cn(panel, "space-y-4 p-6")}><FormHeading /><Skeleton className="h-12 w-full" /></section></div></div>;
}
function SettingsSkeleton() { return <div className="grid gap-3 xl:grid-cols-2"><article className={panel}><div className="border-b border-neutral-100 px-4 py-3 dark:border-neutral-800"><Lines /></div><div className="grid gap-3 p-4"><FormField /><FormField /><div className="grid gap-3 sm:grid-cols-2"><FormField /><FormField /></div><FormField /><FormField /></div></article><article className={panel}><div className="border-b border-neutral-100 px-4 py-3 dark:border-neutral-800"><Lines /></div><div className="grid gap-3 p-4"><div className="max-w-32"><FormField /></div><div className="divide-y divide-neutral-100 rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">{repeat(3).map(i => <div key={i} className="flex items-center gap-3 p-3"><Skeleton className="size-8" /><div className="flex-1"><Lines /></div><Skeleton className="h-5 w-10 rounded-full" /></div>)}</div><div className="flex items-center gap-3 rounded-lg border border-neutral-200 p-3 dark:border-neutral-800"><div className="flex-1"><Lines /></div><Skeleton className="h-9 w-28" /></div></div></article></div>; }
function QrSkeleton() { return <><div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]"><article className={cn(panel, "space-y-4 p-4")}><FormHeading /><Stats count={3} /><FormActions /></article><article className={cn(panel, "space-y-4 p-5")}><FormHeading />{repeat(3).map(i => <Lines key={i} />)}</article></div><section className={cn(panel, "space-y-4 p-4")}><Lines /><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{repeat(9).map(i => <div key={i} className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-800"><Lines /></div>)}</div></section></>; }

const modules = {
  audit: { title: "Auditoría", description: "Registro de operaciones sensibles realizadas en el sistema." },
  cash: { title: "Caja", description: "Cuentas por cobrar y movimientos.", action: true },
  customers: { title: "Clientes", description: "Directorio de contactos y actividad de pedidos.", action: true },
  dashboard: { title: "Resumen operativo", description: "Indicadores según tus permisos. Horario de Lima.", action: true },
  inventory: { title: "Inventario", description: "Stock, alertas y movimientos.", action: true },
  operations: { title: "Reservas y pedidos externos", description: "Controla delivery, recojos y reservas.", action: true },
  orders: { title: "Pedidos activos", description: "Seguimiento de pedidos desde cocina hasta la entrega." },
  products: { title: "Productos y menú", description: "Precios, categorías y disponibilidad.", action: true },
  profile: { title: "Mi perfil", description: "Consulta tu cuenta, tus datos personales y la seguridad de acceso." },
  reports: { title: "Reportes de ventas", description: "Rendimiento de ventas, productos y medios de pago.", action: true },
  settings: { title: "Configuración", description: "Preferencias del restaurante.", action: true },
  qr: { title: "QR físicos de mesas", description: "Gestiona los accesos físicos de las mesas." },
  tables: { title: "Salón y mesas", description: "Estado y atención de las mesas." },
  users: { title: "Usuarios y roles", description: "Gestiona los trabajadores del restaurante.", action: true }
} satisfies Record<string, { title: string; description: string; action?: boolean }>;

export type ModuleName = keyof typeof modules;
export function ModuleContentSkeleton({ module, stats = 4, charts = 4 }: { module: ModuleName; stats?: number; charts?: number }) {
  return <div role="status" aria-busy="true" aria-label="Cargando información" className="space-y-4">
    {module === "audit" && <><div className={cn(panel, "p-3")}><Skeleton className="h-4 w-3/4" /></div><Filters /><TableSkeleton columns={["Acción", "Módulo", "Responsable", "Fecha y hora", "Entidad"]} /></>}
    {module === "cash" && <><Stats count={3} /><Filters /><ListSkeleton /></>}
    {module === "customers" && <><Stats count={2} grid="sm:grid-cols-2" /><Filters /><TableSkeleton columns={["Cliente", "Teléfono", "Correo", "Pedidos", "Estado"]} /></>}
    {module === "dashboard" && <><div className="flex justify-between"><Skeleton className="h-4 w-40" /><Skeleton className="h-4 w-28" /></div>{stats > 0 && <Stats count={stats} grid="sm:grid-cols-2 xl:grid-cols-4" />}<div className="grid gap-4 xl:grid-cols-2">{repeat(charts).map(i => <ChartSkeleton key={i} ranking={i % 2 === 1} />)}</div></>}
    {module === "inventory" && <><Stats count={3} /><Filters /><TableSkeleton columns={["Ingrediente", "Stock actual", "Stock mínimo", "Estado", "Último movimiento", ""]} /></>}
    {module === "operations" && <><Filters search={false} tabs={2} /><Filters /><ListSkeleton detailed /></>}
    {module === "orders" && <><Filters tabs={1} /><OrdersGridSkeleton /><PaginationSkeleton /></>}
    {module === "products" && <><div className="flex gap-4">{repeat(3).map(i => <Skeleton key={i} className="h-3 w-24" />)}</div><Filters tabs={4} /><ProductGridSkeleton /><PaginationSkeleton /></>}
    {module === "profile" && <ProfileSkeleton />}
    {module === "reports" && <><Stats count={4} grid="sm:grid-cols-2 xl:grid-cols-4" /><div className="grid gap-3 xl:grid-cols-[1.45fr_1fr]"><ChartSkeleton /><ChartSkeleton ranking /></div><TableSkeleton columns={["Pedido", "Responsable", "Hora", "Método", "Total"]} /></>}
    {module === "settings" && <SettingsSkeleton />}
    {module === "qr" && <QrSkeleton />}
    {module === "tables" && <><Filters search={false} tabs={4} /><div className="flex gap-2"><Skeleton className="h-8 w-36" /><Skeleton className="h-8 w-28" /></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{repeat(8).map(i => <TableCardSkeleton key={i} />)}</div></>}
    {module === "users" && <><Stats count={3} /><Filters /><TableSkeleton columns={["Trabajador", "Correo", "Rol", "Estado"]} /></>}
  </div>;
}

export function ModuleLoading({ module }: { module: ModuleName }) {
  const definition: { title: string; description: string; action?: boolean } = modules[module];
  return <div className="space-y-4"><PageHeader title={definition.title} description={definition.description} action={definition.action && <HeaderAction />} /><ModuleContentSkeleton module={module} /></div>;
}
