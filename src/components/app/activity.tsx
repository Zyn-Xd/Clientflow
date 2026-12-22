import { formatDateTime } from "@/lib/dates";

export type ActivityEntry = { id: number; summary: string; created_at: string; actor: { full_name: string; email: string } | null };
export const ACTIVITY_COLUMNS = "id, summary, created_at, actor:profiles(full_name, email)";

export function ActivityList({ items, timezone }: { items: ActivityEntry[]; timezone: string }) {
  if (!items.length) return <p className="text-sm text-muted">Nothing has happened here yet.</p>;
  return (
    <ol className="space-y-3.5">
      {items.map((item) => (
        <li key={item.id} className="flex gap-3">
          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-gray-300" aria-hidden />
          <div className="min-w-0"><p className="text-sm break-words">{item.summary}</p><p className="text-[13px] text-muted">{item.actor ? item.actor.full_name || item.actor.email : "ClientFlow"} · <time dateTime={item.created_at}>{formatDateTime(item.created_at, timezone)}</time></p></div>
        </li>
      ))}
    </ol>
  );
}
