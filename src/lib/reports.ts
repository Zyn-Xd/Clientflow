import "server-only";
import type { AppContext } from "@/lib/auth";
import { formatDate, type DateRange } from "@/lib/dates";
import { getMetrics } from "@/lib/metrics";
import { formatMoney, toDecimalString } from "@/lib/money";
import { methodLabel, statusLabel } from "@/lib/options";
import type { InvoiceRow, Metrics, PaymentRow } from "@/types/domain";

export const REPORTS = [
  { value: "profit", label: "Profit and loss" },
  { value: "revenue", label: "Revenue" },
  { value: "expenses", label: "Expenses" },
  { value: "invoices", label: "Invoices" },
  { value: "outstanding", label: "Outstanding" },
  { value: "customers", label: "Customers" },
] as const;
export type ReportType = (typeof REPORTS)[number]["value"];
export const reportType = (value: string | null | undefined): ReportType => REPORTS.find((r) => r.value === value)?.value ?? "profit";

type Cell = string | number | null;
export type Report = {
  type: ReportType; title: string; definition: string; period: string;
  summary: [label: string, value: string][];
  columns: { label: string; type: "text" | "money" | "date" | "number" }[];
  rows: Cell[][];
  metrics?: Metrics;
};

export const cellText = (value: Cell, type: Report["columns"][number]["type"], currency: string) =>
  value === null || value === "" ? "" : type === "money" ? formatMoney(Number(value), currency) : type === "date" ? formatDate(String(value)) : String(value);
export const cellCsv = (value: Cell, type: Report["columns"][number]["type"], currency: string) => (type === "money" && value !== null ? toDecimalString(Number(value), currency) : value);

const MAX_ROWS = 50_000;
/** The API returns at most 1,000 rows per request, so page through instead of silently truncating. */
async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  while (rows.length < MAX_ROWS) {
    const { data, error } = await page(rows.length, rows.length + 999);
    if (error) throw new Error("Could not load the report.", { cause: error });
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return rows;
  }
  throw new Error("This report is too large. Choose a shorter date range.");
}

/** One definition per report, used by the page, the CSV and the PDF, so they cannot disagree. */
export async function buildReport(context: AppContext, type: ReportType, range: DateRange): Promise<Report> {
  const { supabase, workspace: { id, currency }, today } = context;
  const money = (n: number) => formatMoney(n, currency);
  const sum = <T>(rows: T[], pick: (row: T) => number) => rows.reduce((total, row) => total + pick(row), 0);
  const base = { type, title: REPORTS.find((r) => r.value === type)!.label, period: `${formatDate(range.from)} to ${formatDate(range.to)}` };

  switch (type) {
    case "profit": {
      const m = await getMetrics(context, range);
      const net = m.revenue - m.expenses;
      return {
        ...base, metrics: m, definition: "Net income = payments received minus expenses recorded in the period. Unpaid invoices are not counted until money arrives (cash basis). Dates with no money in or out are not listed.",
        summary: [["Revenue", money(m.revenue)], ["Expenses", money(m.expenses)], ["Net income", money(net)], ["Margin", m.revenue > 0 ? `${Math.round((net / m.revenue) * 100)}%` : "n/a"]],
        columns: [{ label: m.bucket === "month" ? "Month starting" : m.bucket === "week" ? "Week starting" : "Date", type: "date" }, { label: "Revenue", type: "money" }, { label: "Expenses", type: "money" }, { label: "Net income", type: "money" }],
        rows: m.series.filter((s) => s.revenue || s.expenses).map((s) => [s.date, s.revenue, s.expenses, s.revenue - s.expenses]),
      };
    }
    case "revenue": {
      const rows = (await fetchAll((a, b) => supabase.from("payment_overview").select("*").eq("workspace_id", id).eq("status", "successful").gte("paid_on", range.from).lte("paid_on", range.to).order("paid_on").order("id").range(a, b))) as PaymentRow[];
      const total = sum(rows, (r) => r.amount), online = sum(rows.filter((r) => r.source === "provider"), (r) => r.amount);
      return {
        ...base, definition: "Every payment received in the period, by payment date. Voided payments are left out.",
        summary: [["Total received", money(total)], ["Payments", String(rows.length)], ["Confirmed online", money(online)], ["Recorded by hand", money(total - online)]],
        columns: [{ label: "Date", type: "date" }, { label: "Customer", type: "text" }, { label: "Invoice", type: "text" }, { label: "Method", type: "text" }, { label: "Source", type: "text" }, { label: "Reference", type: "text" }, { label: "Amount", type: "money" }],
        rows: rows.map((r) => [r.paid_on, r.customer_name ?? "Walk-in sale", r.invoice_number ?? "Direct sale", methodLabel(r.method), r.source === "provider" ? "Confirmed online" : "By hand", r.reference, r.amount]),
      };
    }
    case "expenses": {
      const [rows, m] = await Promise.all([
        fetchAll((a, b) => supabase.from("expenses").select("title, amount, method, spent_on, category:expense_categories(name)").eq("workspace_id", id).is("archived_at", null).gte("spent_on", range.from).lte("spent_on", range.to).order("spent_on").order("id").range(a, b)),
        getMetrics(context, range),
      ]);
      const top = m.expense_categories[0];
      return {
        ...base, metrics: m, definition: "Every expense dated in the period. Archived expenses are left out.",
        summary: [["Total spent", money(sum(rows, (r) => r.amount))], ["Expenses", String(rows.length)], ["Largest category", top ? top.name : "None"]],
        columns: [{ label: "Date", type: "date" }, { label: "Expense", type: "text" }, { label: "Category", type: "text" }, { label: "Paid by", type: "text" }, { label: "Amount", type: "money" }],
        rows: rows.map((r) => [r.spent_on, r.title, r.category?.name ?? "", methodLabel(r.method), r.amount]),
      };
    }
    case "invoices":
    case "outstanding": {
      const open = type === "outstanding";
      const rows = (await fetchAll((a, b) => {
        const query = supabase.from("invoice_overview").select("*").eq("workspace_id", id);
        return (open ? query.in("status", ["sent", "partially_paid", "overdue"]).order("due_date") : query.neq("status", "draft").gte("issue_date", range.from).lte("issue_date", range.to).order("issue_date")).order("id").range(a, b);
      })) as InvoiceRow[];
      const counted = rows.filter((r) => r.status !== "cancelled"), late = rows.filter((r) => r.status === "overdue"), paid = rows.filter((r) => r.status === "paid");
      return {
        ...base, ...(open ? { period: `As of ${formatDate(today)}` } : {}),
        definition: open ? "Everything customers still owe you today, oldest due date first. The date range does not apply." : "Invoices issued in the period. Drafts are left out; cancelled invoices are listed but not counted in the totals.",
        summary: open
          ? [["Owed to you", money(sum(rows, (r) => r.balance))], ["Unpaid invoices", String(rows.length)], ["Overdue", money(sum(late, (r) => r.balance))], ["Overdue invoices", String(late.length)]]
          : [["Invoiced", money(sum(counted, (r) => r.total))], ["Invoices", String(counted.length)], ["Paid in full", `${paid.length} · ${money(sum(paid, (r) => r.total))}`], ["Still owed", money(sum(counted, (r) => r.balance))]],
        columns: [{ label: "Number", type: "text" }, { label: "Customer", type: "text" }, { label: "Issued", type: "date" }, { label: "Due", type: "date" }, { label: "Status", type: "text" }, { label: "Total", type: "money" }, { label: "Paid", type: "money" }, { label: "Balance", type: "money" }],
        rows: rows.map((r) => [r.number, r.customer_name, r.issue_date, r.due_date, statusLabel(r.status), r.total, r.amount_paid, r.balance]),
      };
    }
    case "customers": {
      const rows = await fetchAll((a, b) => supabase.rpc("customer_report", { p_workspace: id, p_from: range.from, p_to: range.to }).range(a, b));
      const added = rows.filter((r) => r.created_on >= range.from && r.created_on <= range.to).length, buyers = rows.filter((r) => r.paid > 0);
      return {
        ...base, definition: "Customers ranked by what they paid in the period. Outstanding is what they owe today.",
        summary: [["Total customers", String(rows.length)], ["New in period", String(added)], ["Paid in period", String(buyers.length)], ["Top customer", buyers[0]?.name ?? "None"]],
        columns: [{ label: "Customer", type: "text" }, { label: "Company", type: "text" }, { label: "Added", type: "date" }, { label: "Invoiced", type: "money" }, { label: "Paid", type: "money" }, { label: "Payments", type: "number" }, { label: "Outstanding", type: "money" }],
        rows: rows.map((r) => [r.name, r.company, r.created_on, r.invoiced, r.paid, r.payment_count, r.outstanding]),
      };
    }
  }
}
