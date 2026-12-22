import type { Metadata } from "next";
import Link from "next/link";
import { ChartColumn, FileSpreadsheet, FileText } from "lucide-react";
import { RevenueChart } from "@/components/charts/charts";
import { CategoryBars } from "@/components/charts/static";
import { PrintButton } from "@/components/print-button";
import { buttonClass } from "@/components/ui/button";
import { hrefWith } from "@/components/ui/data-table";
import { Card, EmptyState, PageHeader } from "@/components/ui/display";
import { DateRangeFilter } from "@/components/ui/filters";
import { requireContext } from "@/lib/auth";
import { resolveRange } from "@/lib/dates";
import { buildReport, cellText, REPORTS, reportType } from "@/lib/reports";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reports" };
const SCREEN_ROWS = 200;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ report?: string; range?: string; from?: string; to?: string }> }) {
  const params = await searchParams;
  const context = await requireContext("reports.view");
  const { workspace } = context, type = reportType(params.report), range = resolveRange(params, workspace.timezone);
  const report = await buildReport(context, type, range);
  const right = (t: string) => t === "money" || t === "number";
  const empty = report.rows.length === 0;
  return (
    <>
      <PageHeader title="Reports" description={<><span className="hidden print:inline">{workspace.name}: </span>{report.title}, {report.period}</>}>
        {type !== "outstanding" && <DateRangeFilter range={range} />}
        <a className={buttonClass({ variant: "secondary" })} download href={hrefWith("/reports/export", params, { format: "csv" })}><FileSpreadsheet aria-hidden />CSV</a>
        <a className={buttonClass({ variant: "secondary" })} download href={hrefWith("/reports/export", params, { format: "pdf" })}><FileText aria-hidden />PDF</a>
        <PrintButton />
      </PageHeader>
      <nav aria-label="Report" className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 print:hidden">
        <ul className="flex w-max gap-1 border-b border-line sm:w-full">
          {REPORTS.map((r) => <li key={r.value}><Link href={hrefWith("/reports", params, { report: r.value })} aria-current={r.value === type ? "page" : undefined} className={cn("-mb-px block border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap", r.value === type ? "border-brand-700 text-brand-800" : "border-transparent text-gray-600 hover:text-ink")}>{r.label}</Link></li>)}
        </ul>
      </nav>
      <div className="space-y-4">
        <Card>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4 print:grid-cols-4">{report.summary.map(([label, value]) => <div key={label}><dt className="text-[13px] text-muted">{label}</dt><dd className="tabular mt-1 text-lg font-semibold break-words">{value}</dd></div>)}</dl>
          <p className="mt-5 border-t border-line pt-4 text-[13px] text-muted">{report.definition}</p>
        </Card>
        {type === "profit" && report.metrics && (
          <div className="grid items-start gap-4 lg:grid-cols-3">
            <Card title="Revenue over time" className="lg:col-span-2 print:hidden"><RevenueChart data={report.metrics.series} bucket={report.metrics.bucket} currency={workspace.currency} /></Card>
            <Card title="Where the money went">{report.metrics.expense_categories.length ? <CategoryBars data={report.metrics.expense_categories} currency={workspace.currency} /> : <p className="text-sm text-muted">No expenses in this period.</p>}</Card>
          </div>
        )}
        {type === "expenses" && !!report.metrics?.expense_categories.length && <Card title="By category"><CategoryBars data={report.metrics.expense_categories} currency={workspace.currency} /></Card>}
        <Card flush title="Detail">
          {empty ? <EmptyState icon={ChartColumn} title="Nothing to report">{type === "outstanding" ? "No one owes you anything right now." : "There are no records in these dates. Try a wider range."}</EmptyState> : (
            <div className="overflow-x-auto">
              <table className="tabular w-full text-sm">
                <caption className="sr-only">{report.title}</caption>
                <thead><tr className="border-y border-line bg-gray-50/70 text-xs text-muted">{report.columns.map((c) => <th scope="col" key={c.label} className={cn("px-5 py-2.5 font-medium whitespace-nowrap", right(c.type) ? "text-right" : "text-left")}>{c.label}</th>)}</tr></thead>
                <tbody className="divide-y divide-gray-100">{report.rows.slice(0, SCREEN_ROWS).map((row, i) => <tr key={i}>{row.map((v, j) => <td key={j} className={cn("px-5 py-2.5", right(report.columns[j].type) ? "text-right whitespace-nowrap" : report.columns[j].type === "date" ? "whitespace-nowrap" : "max-w-60 truncate")}>{cellText(v, report.columns[j].type, workspace.currency)}</td>)}</tr>)}</tbody>
              </table>
              {report.rows.length > SCREEN_ROWS && <p className="border-t border-line px-5 py-3 text-[13px] text-muted">Showing the first {SCREEN_ROWS} of {report.rows.length} rows. Totals cover all of them; export for the full list.</p>}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
