import type { Metadata } from "next";
import { FileText, Plus, SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, PAGE_SIZE, pageNumber, Pagination } from "@/components/ui/data-table";
import { Card, EmptyState, PageHeader, StatusBadge } from "@/components/ui/display";
import { DateRangeFilter, FilterSelect, SearchInput } from "@/components/ui/filters";
import { requireContext } from "@/lib/auth";
import { formatDate, resolveRange } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { INVOICE_STATUSES } from "@/lib/options";
import { isUuid, searchTerm } from "@/lib/utils";
import type { InvoiceRow } from "@/types/domain";

export const metadata: Metadata = { title: "Invoices" };
const SORTS = ["number", "customer_name", "issue_date", "due_date", "total", "balance"] as const;

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; range?: string; from?: string; to?: string; customer?: string; sort?: string; dir?: string; page?: string }> }) {
  const params = await searchParams;
  const { supabase, workspace, can } = await requireContext("invoices.view");
  const page = pageNumber(params.page), q = searchTerm(params.q);
  const range = params.range ? resolveRange(params, workspace.timezone) : null;
  const sort = SORTS.find((s) => s === params.sort) ?? "issue_date", ascending = params.dir === "asc";
  let query = supabase.from("invoice_overview").select("*", { count: "exact" }).eq("workspace_id", workspace.id);
  if (params.status === "unpaid") query = query.in("status", ["sent", "partially_paid", "overdue"]);
  else if (INVOICE_STATUSES.some((s) => s.value === params.status)) query = query.eq("status", params.status!);
  if (range) query = query.gte("issue_date", range.from).lte("issue_date", range.to);
  if (isUuid(params.customer)) query = query.eq("customer_id", params.customer);
  if (q) query = query.or(`number.ilike.%${q}%,customer_name.ilike.%${q}%`);
  const { data, count, error } = await query.order(sort, { ascending }).order("number", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error && error.code !== "PGRST103") throw new Error("Could not load invoices.", { cause: error });
  const rows = (data ?? []) as InvoiceRow[];
  const filtered = !!(q || params.status || range || params.customer);
  return (
    <>
      <PageHeader title="Invoices" description="Create, send and track what you are owed">{can("invoices.write") && <ButtonLink href="/invoices/new"><Plus />Create invoice</ButtonLink>}</PageHeader>
      <Card flush>
        <div className="flex flex-wrap gap-2 p-4">
          <SearchInput placeholder="Search number or customer" />
          <FilterSelect name="status" label="Status" all="Any status" options={[{ value: "unpaid", label: "All unpaid" }, ...INVOICE_STATUSES]} />
          <DateRangeFilter range={range} all="Any issue date" />
        </div>
        {rows.length ? (
          <>
            <DataTable caption="Invoices" rows={rows} href={(i) => `/invoices/${i.id}`} sort={{ path: "/invoices", params, key: sort, ascending }} columns={[
              { header: "Number", sort: "number", mobile: "subtitle", cell: (i) => i.number },
              { header: "Customer", sort: "customer_name", mobile: "title", cell: (i) => i.customer_name, className: "max-w-56 truncate" },
              { header: "Issued", sort: "issue_date", cell: (i) => formatDate(i.issue_date), className: "whitespace-nowrap text-gray-600" },
              { header: "Due", sort: "due_date", mobile: "subtitle", cell: (i) => <><span className="md:hidden">due </span>{formatDate(i.due_date)}</>, className: "whitespace-nowrap text-gray-600" },
              { header: "Status", mobile: "badge", cell: (i) => <StatusBadge status={i.status} /> },
              { header: "Total", sort: "total", align: "right", mobile: "value", cell: (i) => formatMoney(i.total, i.currency) },
              { header: "Balance", sort: "balance", align: "right", cell: (i) => i.status === "draft" ? <span className="text-muted">Not sent</span> : formatMoney(i.balance, i.currency) },
            ]} />
            <Pagination page={page} total={count ?? 0} path="/invoices" params={params} />
          </>
        ) : filtered || page > 1 ? <EmptyState icon={SearchX} title="No invoices match" action={<ButtonLink href="/invoices" variant="secondary" size="sm">Clear filters</ButtonLink>} /> : (
          <EmptyState icon={FileText} title="Create your first invoice" action={can("invoices.write") && <ButtonLink href="/invoices/new">Create invoice</ButtonLink>}>Add your items and ClientFlow works out discounts, tax and totals. Then share it by link, email or PDF.</EmptyState>
        )}
      </Card>
    </>
  );
}
