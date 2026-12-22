import type { NextRequest } from "next/server";
import { getContext } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { resolveRange } from "@/lib/dates";
import { pdfResponse } from "@/lib/pdf/invoice";
import { renderReportPdf } from "@/lib/pdf/report";
import { buildReport, cellCsv, reportType } from "@/lib/reports";

export async function GET(request: NextRequest) {
  const context = await getContext();
  if (!context?.can("reports.view")) return new Response("Not found", { status: 404 });
  const params = Object.fromEntries(request.nextUrl.searchParams);
  const { workspace } = context, range = resolveRange(params, workspace.timezone), type = reportType(params.report);
  const report = await buildReport(context, type, range);
  const name = `clientflow-${type}-${type === "outstanding" ? context.today : `${range.from}-to-${range.to}`}`;
  if (params.format === "pdf") return pdfResponse(await renderReportPdf(report, workspace), `${name}.pdf`);
  const header = report.columns.map((c) => (c.type === "money" ? `${c.label} (${workspace.currency})` : c.label));
  const csv = toCsv(header, report.rows.map((row) => row.map((value, i) => cellCsv(value, report.columns[i].type, workspace.currency))));
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"`, "Cache-Control": "private, no-store" } });
}
