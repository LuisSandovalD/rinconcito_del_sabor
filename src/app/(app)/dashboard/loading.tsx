import { ModuleSkeleton } from "@/components/module-states";
import { PageHeader } from "@/components/ui";

export default function Loading() { return <div className="space-y-4"><PageHeader title="Resumen operativo" /><ModuleSkeleton layout="dashboard" stats={4} /></div>; }
