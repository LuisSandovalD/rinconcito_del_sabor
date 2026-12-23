"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Mail, ShieldCheck, Clock3, CalendarDays, UserRound } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client-api";
import { Button, Input, Badge } from "@/components/ui";
import { ProfileAvatar } from "@/components/profile-avatar";

import { profileInputSchema, type StaffProfile } from "@/lib/profile";
import { PasswordForm } from "@/components/profile/password-form";

const moduleNames: Record<string, string> = { dashboard: "Inicio", tables: "Mesas", orders: "Pedidos", kitchen: "Cocina", products: "Productos", recipes: "Recetas", inventory: "Inventario", sales: "Ventas", cash: "Caja", customers: "Clientes", reservations: "Reservas", delivery: "Delivery", purchases: "Compras", suppliers: "Proveedores", expenses: "Gastos", payments: "Pagos", reports: "Reportes", users: "Usuarios", roles: "Roles", audit: "Auditoría", settings: "Configuración" };
const actionNames: Record<string, string> = { view: "Consultar", create: "Crear", update: "Editar", manage: "Administrar", open: "Abrir", close: "Cerrar", cancel: "Cancelar", disable: "Desactivar", transfer: "Transferir", merge: "Unir", split: "Dividir", priority: "Priorizar", discount: "Descontar", start: "Iniciar", prepare: "Preparar", complete: "Completar", adjust: "Ajustar", loss: "Merma", movements: "Movimientos", refund: "Reembolsar", withdraw: "Retirar", change_price: "Cambiar precio" };
const date = (value: string | null) => value ? new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" }).format(new Date(value)) : "Sin registro";
type Signature = { cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string };

export function ProfileForm({ profile }: { profile: StaffProfile }) {
  const client = useQueryClient();
  const [firstName, setFirstName] = useState(profile.firstName);
  const [lastName, setLastName] = useState(profile.lastName);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [uploading, setUploading] = useState(false);
  const mutation = useMutation({ mutationFn: () => api<StaffProfile>("/api/profile", { method: "PATCH", body: JSON.stringify({ firstName, lastName, phone: phone.trim() || null, avatarUrl }) }), onSuccess: result => { setFirstName(result.firstName); setLastName(result.lastName); setPhone(result.phone ?? ""); setAvatarUrl(result.avatarUrl); client.setQueryData(["profile"], result); void client.invalidateQueries({ queryKey: ["session"] }); toast.success("Perfil actualizado."); }, onError: error => toast.error(error.message) });

  async function upload(file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) { toast.error("Selecciona una imagen JPG, PNG o WebP de hasta 2 MB."); return; }
    setUploading(true);
    try {
      const signature = await api<Signature>("/api/profile/upload", { method: "POST", body: "{}" });
      const body = new FormData();
      body.append("file", file);
      body.append("api_key", signature.apiKey);
      body.append("timestamp", String(signature.timestamp));
      body.append("folder", signature.folder);
      body.append("signature", signature.signature);
      const response = await fetch(`https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`, { method: "POST", body });
      const result = await response.json() as { secure_url?: string };
      if (!response.ok || !result.secure_url) throw new Error("No se pudo subir la imagen.");
      setAvatarUrl(result.secure_url);
      toast.success("Imagen cargada. Guarda el perfil para aplicar los cambios.");
    } catch (error) { toast.error((error as Error).message); } finally { setUploading(false); }
  }
  return <div className="grid items-start gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
    <aside className="motion-surface space-y-5 rounded-xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex flex-col items-center gap-3 text-center"><ProfileAvatar name={`${firstName} ${lastName}`} url={avatarUrl} size={112} /><h2 className="text-xl font-semibold">{firstName} {lastName}</h2><div className="flex flex-wrap justify-center gap-1">{profile.roles.map(role => <Badge key={role}>{role}</Badge>)}</div><Badge tone={profile.status === "ACTIVE" ? "success" : "neutral"}>{profile.status === "ACTIVE" ? "Cuenta activa" : "Cuenta inactiva"}</Badge></div>
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-300 p-2 text-sm transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800"><Camera size={16} />{uploading ? "Subiendo…" : "Cambiar fotografía"}<input type="file" disabled={uploading || mutation.isPending} accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={event => { const file = event.target.files?.[0]; if (file) void upload(file); event.target.value = ""; }} /></label>
      {avatarUrl && <Button variant="ghost" className="w-full" onClick={() => setAvatarUrl(null)} disabled={uploading || mutation.isPending}>Quitar fotografía</Button>}
      <p className="text-center text-xs text-neutral-500">JPG, PNG o WebP · Máximo 2 MB</p>
      <dl className="space-y-4 border-t border-neutral-100 pt-4 text-sm dark:border-neutral-800">
        <div><dt className="flex items-center gap-2 text-neutral-500"><Mail size={15} />Correo electrónico</dt><dd className="mt-1 break-all">{profile.email}</dd></div>
        <div><dt className="flex items-center gap-2 text-neutral-500"><CalendarDays size={15} />Miembro desde</dt><dd className="mt-1">{date(profile.createdAt)}</dd></div>
        <div><dt className="flex items-center gap-2 text-neutral-500"><Clock3 size={15} />Último acceso</dt><dd className="mt-1">{date(profile.lastLoginAt)}</dd></div>
        <div><dt className="text-neutral-500">Identificador de usuario</dt><dd className="mt-1 break-all text-xs">{profile.id}</dd></div>
        <div><dt className="text-neutral-500">Última actualización</dt><dd className="mt-1">{date(profile.updatedAt)}</dd></div>
      </dl>
    </aside>
    <div className="min-w-0 space-y-5">
      <form className="motion-surface space-y-5 rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6" onSubmit={event => { event.preventDefault(); const validated = profileInputSchema.safeParse({ firstName, lastName, phone: phone.trim() || null, avatarUrl }); if (!validated.success) { toast.error(validated.error.issues[0].message); return; } mutation.mutate(); }}>
        <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-neutral-100 dark:bg-neutral-800"><UserRound size={19} /></span><div><h2 className="text-lg font-semibold">Información personal</h2><p className="text-sm text-neutral-500">Actualiza tus datos de contacto.</p></div></div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1.5 text-sm">Nombres<Input autoComplete="given-name" value={firstName} onChange={e => setFirstName(e.target.value)} minLength={2} maxLength={80} required /></label><label className="space-y-1.5 text-sm">Apellidos<Input autoComplete="family-name" value={lastName} onChange={e => setLastName(e.target.value)} minLength={2} maxLength={80} required /></label><label className="space-y-1.5 text-sm">Teléfono<Input type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} maxLength={25} placeholder="Opcional" /></label><label className="space-y-1.5 text-sm">Correo electrónico<Input autoComplete="email" value={profile.email} readOnly /></label></div>
        <p className="flex items-start gap-2 text-sm text-neutral-500"><ShieldCheck size={16} className="shrink-0" />El correo de acceso, los roles y los permisos los administra el responsable del sistema.</p>
        <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={uploading || mutation.isPending} onClick={() => { setFirstName(profile.firstName); setLastName(profile.lastName); setPhone(profile.phone ?? ""); setAvatarUrl(profile.avatarUrl); }}>Restablecer</Button><Button type="submit" loading={mutation.isPending} disabled={uploading || mutation.isPending}>Guardar cambios</Button></div>
      </form>
      <PasswordForm />
      <section className="motion-surface rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6"><div className="flex items-start gap-3"><ShieldCheck size={22} className="mt-1 shrink-0 text-neutral-500" /><div><h2 className="text-lg font-semibold">Acceso y permisos</h2><p className="text-sm text-neutral-500">{profile.roles.join(" · ")} · {profile.permissions.length} permisos asignados</p></div></div><details className="mt-4 rounded-lg border border-neutral-200 p-3 dark:border-neutral-800"><summary className="cursor-pointer text-sm font-medium">Consultar permisos asignados</summary><div className="mt-3 flex flex-wrap gap-2">{profile.permissions.map(permission => { const [module, action] = permission.split("."); return <Badge key={permission}>{(moduleNames[module] ?? module)} · {(actionNames[action] ?? action)}</Badge>; })}</div></details></section>
    </div>
  </div>;
}
