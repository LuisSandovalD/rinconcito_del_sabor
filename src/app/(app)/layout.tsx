import { redirect } from "next/navigation";
import { RealtimeBridge } from "@/components/providers";
import { AppShell } from "@/components/app-shell";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export default async function ProtectedLayout({ children }: { children: React.ReactNode }) { const user = await getCurrentUser(); if (!user) redirect("/login"); return <RealtimeBridge><AppShell initialSession={user}>{children}</AppShell></RealtimeBridge>; }
