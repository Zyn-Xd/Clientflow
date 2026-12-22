import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { INVOICE_STATUSES } from "@/lib/options";
import { cn } from "@/lib/utils";
import type { Metrics } from "@/types/domain";

/** Charts that need no JavaScript: every bar is labelled with its own value. */

export function StatTile({ label, value, icon: Icon, note, change, upIsGood = true }: { label: string; value: string; icon: LucideIcon; note?: ReactNode; change?: { current: number; previous: number }; upIsGood?: boolean }) {
  // A percentage needs a positive previous figure; otherwise there is nothing honest to compare with.
  const percent = change && change.previous > 0 ? Math.round(((change.current - change.previous) / change.previous) * 100) : null;
  const good = percent !== null && percent !== 0 && percent > 0 === upIsGood;
  const Trend = (percent ?? 0) >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <div className="flex flex-col rounded-xl border border-line bg-white p-4 shadow-card sm:p-5">
      <p className="flex items-center justify-between gap-2 text-[13px] text-muted">{label}<Icon className="size-4 shrink-0 text-gray-400" strokeWidth={1.8} aria-hidden /></p>
      <p className="tabular mt-2 text-lg font-semibold tracking-tight break-all sm:text-[22px]">{value}</p>
      <p className="mt-auto pt-1.5 text-xs text-muted">
        {percent !== null && <span className={cn("mr-1 inline-flex items-center font-medium", percent === 0 ? "text-gray-600" : good ? "text-brand-700" : "text-red-700")}><Trend className="size-3.5" aria-hidden />{Math.abs(percent) > 999 ? "999+" : Math.abs(percent)}%</span>}
        {percent !== null ? "vs previous period" : note ?? "No earlier period to compare"}
      </p>
    </div>
  );
}

export function CategoryBars({ data, currency }: { data: Metrics["expense_categories"]; currency: string }) {
  const total = data.reduce((sum, d) => sum + d.total, 0);
  const shown = data.length > 7 ? [...data.slice(0, 6), { name: `${data.length - 6} other categories`, total: data.slice(6).reduce((s, d) => s + d.total, 0) }] : data;
  const max = Math.max(...shown.map((d) => d.total));
  return (
    <ul className="space-y-3.5">
      {shown.map((d) => (
        <li key={d.name}>
          <div className="mb-1.5 flex justify-between gap-4 text-[13px]"><span className="truncate text-gray-700">{d.name}</span><span className="tabular shrink-0 font-medium">{formatMoney(d.total, currency)} <span className="font-normal text-muted">{Math.round((d.total / total) * 100)}%</span></span></div>
          <div className="h-2 rounded-full bg-gray-100"><div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.max((d.total / max) * 100, 1)}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

const statusColor: Record<string, string> = { paid: "bg-brand-600", partially_paid: "bg-amber-500", sent: "bg-blue-600", overdue: "bg-red-600" };
export function StatusBreakdown({ data, currency }: { data: Metrics["invoice_status"]; currency: string }) {
  const rows = INVOICE_STATUSES.flatMap((s) => data.filter((d) => d.status === s.value).map((d) => ({ ...d, label: s.label })));
  const total = rows.reduce((sum, r) => sum + r.total, 0) || 1;
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>{rows.map((r) => <div key={r.status} className={cn("min-w-1", statusColor[r.status])} style={{ width: `${(r.total / total) * 100}%` }} />)}</div>
      <ul className="mt-4 space-y-2.5">
        {rows.map((r) => (
          <li key={r.status} className="flex items-center gap-2.5 text-[13px]"><span className={cn("size-2.5 rounded-sm", statusColor[r.status])} aria-hidden /><span className="text-gray-700">{r.label}</span><span className="text-muted">{r.count}</span><span className="tabular ml-auto font-medium">{formatMoney(r.total, currency)}</span></li>
        ))}
      </ul>
    </div>
  );
}

/** The chart's data as a table, for screen readers and for anyone who wants exact figures. */
export function SeriesTable({ data, bucket, currency, columns }: { data: Metrics["series"]; bucket: Metrics["bucket"]; currency: string; columns: { key: "revenue" | "expenses" | "invoiced"; label: string }[] }) {
  return (
    <details className="mt-3 text-[13px] print:hidden">
      <summary className="w-fit text-muted hover:text-ink">View as table</summary>
      <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-line">
        <table className="tabular w-full">
          <thead className="sticky top-0 bg-gray-50 text-left text-xs text-muted"><tr><th scope="col" className="px-3 py-2 font-medium">{bucket === "week" ? "Week of" : bucket === "month" ? "Month" : "Date"}</th>{columns.map((c) => <th scope="col" key={c.key} className="px-3 py-2 text-right font-medium">{c.label}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-100">{data.map((row) => <tr key={row.date}><th scope="row" className="px-3 py-1.5 text-left font-normal">{formatDate(row.date, bucket === "month" ? { month: "long", year: "numeric" } : undefined)}</th>{columns.map((c) => <td key={c.key} className="px-3 py-1.5 text-right">{formatMoney(row[c.key], currency)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}
