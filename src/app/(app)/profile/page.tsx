"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client-api";
import { Button, Input, PageHeader, Badge } from "@/components/ui";
import { ModuleSkeleton, QueryError } from "@/components/module-states";
import { ProfileAvatar } from "@/components/profile-avatar";

type Profile = { firstName: string; lastName: string; email: string; avatarUrl: string | null; roles: string[]; createdAt: string };
type Signature = { cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string };

function ProfileForm({ profile }: { profile: Profile }) {
  const client = useQueryClient();
  const [firstName, setFirstName] = useState(profile.firstName);
  const [lastName, setLastName] = useState(profile.lastName);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [uploading, setUploading] = useState(false);
  const mutation = useMutation({ mutationFn: () => api<Profile>("/api/profile", { method: "PATCH", body: JSON.stringify({ firstName, lastName, avatarUrl }) }), onSuccess: result => { client.setQueryData(["profile"], result); void client.invalidateQueries({ queryKey: ["session"] }); toast.success("Perfil actualizado."); }, onError: error => toast.error(error.message) });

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
  return <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
    <aside className="space-y-4 rounded-xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex flex-col items-center gap-3 text-center"><ProfileAvatar name={`${firstName} ${lastName}`} url={avatarUrl} size={112} /><h2 className="text-xl font-semibold">{firstName} {lastName}</h2><div className="flex flex-wrap justify-center gap-1">{profile.roles.map(role => <Badge key={role}>{role}</Badge>)}</div></div>
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-300 p-2 text-sm dark:border-neutral-700"><Camera size={16} />{uploading ? "Subiendo…" : "Cambiar fotografía"}<input type="file" disabled={uploading || mutation.isPending} accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={event => { const file = event.target.files?.[0]; if (file) void upload(file); event.target.value = ""; }} /></label>
      {avatarUrl && <Button variant="ghost" className="w-full" onClick={() => setAvatarUrl(null)} disabled={uploading || mutation.isPending}>Quitar fotografía</Button>}
      <p className="text-center text-xs text-neutral-500">JPG, PNG o WebP · Máximo 2 MB</p>
      <p className="flex items-center gap-2 break-all text-sm text-neutral-500"><Mail size={16} />{profile.email}</p>
    </aside>
    <form className="space-y-5 rounded-xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900" onSubmit={event => { event.preventDefault(); mutation.mutate(); }}>
      <h2 className="text-lg font-semibold">Información personal</h2>
      <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm">Nombres<Input value={firstName} onChange={e => setFirstName(e.target.value)} minLength={2} maxLength={80} required /></label><label className="space-y-1 text-sm">Apellidos<Input value={lastName} onChange={e => setLastName(e.target.value)} minLength={2} maxLength={80} required /></label></div>
      <label className="block space-y-1 text-sm">Correo electrónico<Input value={profile.email} readOnly disabled /></label>
      <p className="flex items-center gap-2 text-sm text-neutral-500"><ShieldCheck size={16} />Tu correo y tus permisos los administra el responsable del sistema.</p>
      <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={uploading || mutation.isPending} onClick={() => { setFirstName(profile.firstName); setLastName(profile.lastName); setAvatarUrl(profile.avatarUrl); }}>Restablecer</Button><Button type="submit" loading={mutation.isPending} disabled={uploading || mutation.isPending}>Guardar cambios</Button></div>
    </form>
  </div>;
}

export default function ProfilePage() {
  const { data, isError, refetch } = useQuery({ queryKey: ["profile"], queryFn: () => api<Profile>("/api/profile") });
  return <div className="space-y-5"><PageHeader title="Mi perfil" description="Consulta y actualiza tus datos personales." />{isError ? <QueryError retry={() => void refetch()} /> : data ? <ProfileForm profile={data} /> : <ModuleSkeleton layout="form" />}</div>;
}
