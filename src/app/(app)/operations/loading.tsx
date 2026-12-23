import { ModuleSkeleton } from "@/components/module-states";
import { PageHeader } from "@/components/ui";

export default function Loading() { return <div className="space-y-4"><PageHeader title="Reservas y pedidos externos" /><ModuleSkeleton layout="table" stats={0} /></div>; }
