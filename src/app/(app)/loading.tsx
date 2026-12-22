import { Skeleton } from "@/components/ui/display";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <div className="mb-6 space-y-2"><Skeleton className="h-7 w-44" /><Skeleton className="h-4 w-64" /></div>
      <div className="space-y-px overflow-hidden rounded-xl border border-line bg-white p-5"><div className="space-y-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-9" />)}</div></div>
    </div>
  );
}
