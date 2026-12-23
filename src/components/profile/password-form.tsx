"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button, Input } from "@/components/ui";
import { api } from "@/lib/client-api";
import { passwordChangeSchema } from "@/lib/profile";

function PasswordField({ label, value, onChange, current = false }: { label: string; value: string; onChange: (value: string) => void; current?: boolean }) {
  const [visible, setVisible] = useState(false);
  return <label className="block space-y-1.5 text-sm"><span>{label}</span><div className="relative"><Input type={visible ? "text" : "password"} autoComplete={current ? "current-password" : "new-password"} value={value} maxLength={128} required onChange={event => onChange(event.target.value)} className="pr-11" /><button type="button" onClick={() => setVisible(value => !value)} aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} className="absolute inset-y-0 right-0 grid w-10 place-items-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white">{visible ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>;
}

export function PasswordForm() {
  const router = useRouter();
  const client = useQueryClient();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: () => api("/api/profile/password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword, confirmPassword }) }),
    onSuccess: () => { setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); client.clear(); toast.success("Contraseña actualizada. Inicia sesión con tu nueva contraseña."); router.replace("/login"); router.refresh(); },
    onError: error => setError(error.message)
  });
  return <form className="motion-surface space-y-5 rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6" onSubmit={event => { event.preventDefault(); const result = passwordChangeSchema.safeParse({ currentPassword, newPassword, confirmPassword }); if (!result.success) { setError(result.error.issues[0].message); return; } setError(""); mutation.mutate(); }}>
    <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-neutral-100 dark:bg-neutral-800"><LockKeyhole size={19} /></span><div><h2 className="text-lg font-semibold">Seguridad y contraseña</h2><p className="text-sm text-neutral-500">Protege el acceso a tu cuenta.</p></div></div>
    <PasswordField label="Contraseña actual" value={currentPassword} onChange={setCurrentPassword} current />
    <div className="grid gap-4 sm:grid-cols-2"><PasswordField label="Nueva contraseña" value={newPassword} onChange={setNewPassword} /><PasswordField label="Confirmar nueva contraseña" value={confirmPassword} onChange={setConfirmPassword} /></div>
    <p className="flex items-start gap-2 rounded-lg bg-neutral-50 p-3 text-sm text-neutral-600 dark:bg-neutral-800/50 dark:text-neutral-300"><ShieldCheck size={17} className="shrink-0" />Usa al menos 12 caracteres, una mayúscula y un número. Al cambiarla, se cerrarán todas tus sesiones.</p>
    {error && <p role="alert" className="rounded-lg border border-red-200 p-3 text-sm text-red-700 dark:border-red-900 dark:text-red-300">{error}</p>}
    <div className="flex justify-end"><Button type="submit" loading={mutation.isPending} disabled={mutation.isPending}>Cambiar contraseña</Button></div>
  </form>;
}
