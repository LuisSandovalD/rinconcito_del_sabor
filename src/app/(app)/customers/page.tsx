"use client";

import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, UsersRound, Plus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client-api";
import { matchesSearch } from "@/lib/search";
import { Badge, Button, EmptyState, Input, PageHeader, Pagination, StatCard, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui";
import { ModuleContentSkeleton } from "@/components/loading/module-loading";
import { QueryError } from "@/components/module-states";

type Customer = { id: string; name: string; phone: string | null; email: string | null; status: string; _count: { orders: number } };
export default function CustomersPage() {
  const client = useQueryClient();
  const { data, isError, refetch } = useQuery({ queryKey: ["customers"], queryFn: () => api<Customer[]>("/api/customers") });
  const { data: session } = useQuery({ queryKey: ["session"], queryFn: () => api<{ permissions: string[] }>("/api/auth/session") });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const filtered = useMemo(() => (data ?? []).filter(customer => matchesSearch(search, customer.name, customer.phone, customer.email)), [data, search]);
  const pages = Math.max(1, Math.ceil(filtered.length / 15));
  const current = Math.min(page, pages);
  const create = useMutation({ mutationFn: () => api<Customer>("/api/customers", { method: "POST", body: JSON.stringify({ name, phone: phone.trim() || null, email: email.trim() || null }) }), onSuccess: row => { client.setQueryData<Customer[]>(["customers"], previous => [...(previous ?? []), row].sort((a, b) => a.name.localeCompare(b.name))); setOpen(false); setName(""); setPhone(""); setEmail(""); toast.success("Cliente registrado."); }, onError: error => toast.error(error.message) });
  return <div className="space-y-5"><PageHeader title="Clientes" description="Directorio de contactos y actividad de pedidos." action={session?.permissions.includes("customers.create") && <Button onClick={() => setOpen(true)}><Plus size={16} />Nuevo cliente</Button>} />
    {isError ? <QueryError retry={() => void refetch()} /> : !data ? <ModuleContentSkeleton module="customers" /> : <><section className="grid gap-3 sm:grid-cols-2"><StatCard icon={<UsersRound size={18} />} label="Clientes registrados" value={data.length} /><StatCard label="Clientes con pedidos" value={data.filter(row => row._count.orders > 0).length} /></section><div className="relative max-w-md"><Search size={17} className="absolute left-3 top-3 text-neutral-400" /><Input aria-label="Buscar clientes" placeholder="Buscar por nombre, teléfono o correo" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} className="pl-9" /></div>
    {filtered.length ? <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"><Table><TableHeader><TableRow><TableHead>Cliente</TableHead><TableHead>Teléfono</TableHead><TableHead>Correo</TableHead><TableHead>Pedidos</TableHead><TableHead>Estado</TableHead></TableRow></TableHeader><TableBody>{filtered.slice((current - 1) * 15, current * 15).map(row => <TableRow key={row.id}><TableCell className="font-medium">{row.name}</TableCell><TableCell>{row.phone ?? "—"}</TableCell><TableCell>{row.email ?? "—"}</TableCell><TableCell>{row._count.orders}</TableCell><TableCell><Badge>{row.status === "ACTIVE" ? "Activo" : "No activo"}</Badge></TableCell></TableRow>)}</TableBody></Table><div className="p-3"><Pagination page={current} totalPages={pages} totalItems={filtered.length} pageSize={15} onPageChange={setPage} /></div></div> : <EmptyState icon={<UsersRound />} title="Sin clientes" detail="No hay registros que coincidan con la búsqueda." />}</>}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>Registrar cliente</DialogTitle><DialogDescription>Completa los datos de contacto.</DialogDescription></DialogHeader><form className="space-y-4" onSubmit={e => { e.preventDefault(); create.mutate(); }}><label className="block space-y-1">Nombre completo<Input required minLength={2} maxLength={120} value={name} onChange={e => setName(e.target.value)} /></label><label className="block space-y-1">Teléfono<Input type="tel" value={phone} onChange={e => setPhone(e.target.value)} /></label><label className="block space-y-1">Correo<Input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label><Button type="submit" loading={create.isPending} className="w-full">Guardar cliente</Button></form></DialogContent></Dialog>
  </div>;
}
