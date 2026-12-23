import { ModuleSkeleton } from "@/components/module-states";
import { PageHeader } from "@/components/ui";

export default function Loading() { return <div className="space-y-4"><PageHeader title="Salón y mesas" /><ModuleSkeleton layout="cards" stats={0} /></div>; }
