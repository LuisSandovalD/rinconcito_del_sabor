"use client";
import { usePathname } from "next/navigation";
import { Skeleton } from "@/components/ui";
import { KitchenPageSkeleton } from "@/components/module-states";
import { ModuleLoading, type ModuleName } from "./module-loading";
import { AuthPageSkeleton, ConsentPageSkeleton, CustomerAccountSkeleton, LegalPageSkeleton, ScannerPageSkeleton, StorefrontPageSkeleton, TableMenuSkeleton } from "./public-loading";

const staffModules = new Set<ModuleName>(["audit", "cash", "customers", "dashboard", "inventory", "operations", "orders", "products", "profile", "reports", "settings", "tables", "users"]);
export function RootLoading() {
  const path = usePathname();
  const module = path.split("/")[1] as ModuleName;
  if (module === ("kitchen" as ModuleName)) return <KitchenPageSkeleton />;
  if (path === "/menu") return <ScannerPageSkeleton />;
  if (path.startsWith("/menu/mesa/")) return <TableMenuSkeleton />;
  if (path === "/cuenta") return <CustomerAccountSkeleton />;
  if (path === "/cuenta/registro") return <AuthPageSkeleton fields={4} />;
  if (path === "/personal/recuperar" || path === "/forgot-password") return <AuthPageSkeleton fields={1} />;
  if (path === "/personal/restablecer" || path === "/reset-password") return <AuthPageSkeleton fields={1} />;
  if (["/login", "/cuenta/login", "/personal/acceso"].includes(path)) return <AuthPageSkeleton />;
  if (path.startsWith("/delivery/confirmar")) return <ConsentPageSkeleton />;
  if (["/privacidad", "/terminos", "/terminos-y-condiciones"].includes(path)) return <LegalPageSkeleton />;
  if (!staffModules.has(module)) return <StorefrontPageSkeleton />;
  return <div className="flex min-h-dvh bg-neutral-50 dark:bg-neutral-950"><aside className="hidden w-[250px] shrink-0 space-y-3 border-r border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950 lg:block"><Skeleton className="h-10 w-36" />{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</aside><div className="min-w-0 flex-1"><header className="flex h-14 items-center justify-between border-b border-neutral-200 px-5 dark:border-neutral-800"><Skeleton className="h-9 w-48" /><Skeleton className="size-8 rounded-full" /></header><main className="p-4 sm:p-5 lg:p-6"><ModuleLoading module={path === "/settings/qr" ? "qr" : module} /></main></div></div>;
}
