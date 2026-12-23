import { ModuleSkeleton } from "@/components/module-states";
import { PageHeader } from "@/components/ui";

export default function Loading() { return <div className="space-y-4"><PageHeader title="QR físicos de mesas" /><ModuleSkeleton layout="table" stats={3} /></div>; }
