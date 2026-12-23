"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/client-api";
import { PageHeader } from "@/components/ui";
import { QueryError } from "@/components/module-states";
import { ModuleContentSkeleton } from "@/components/loading/module-loading";
import { ProfileForm } from "@/components/profile/profile-form";
import type { StaffProfile } from "@/lib/profile";

export default function ProfilePage() {
  const { data, isError, refetch } = useQuery({ queryKey: ["profile"], queryFn: () => api<StaffProfile>("/api/profile") });
  return <div className="space-y-5"><PageHeader title="Mi perfil" description="Consulta tu cuenta, tus datos personales y la seguridad de acceso." />{isError ? <QueryError retry={() => void refetch()} /> : data ? <ProfileForm key={data.id} profile={data} /> : <ModuleContentSkeleton module="profile" />}</div>;
}
