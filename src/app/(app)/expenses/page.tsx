import type { Metadata } from "next";
import { Paperclip, Plus, ReceiptText, SearchX } from "lucide-react";
import { CategoryBars } from "@/components/charts/static";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, PAGE_SIZE, pageNumber, Pagination } from "@/components/ui/data-table";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/display";
import { DateRangeFilter, FilterSelect, SearchInput } from "@/components/ui/filters";
import { requireContext } from "@/lib/auth";
import { formatDate, resolveRange } from "@/lib/dates";
import { getMetrics } from "@/lib/metrics";
import { formatMoney } from "@/lib/money";
import { methodLabel } from "@/lib/options";
import { isUuid, searchTerm } from "@/lib/utils";

export const metadata: Metadata = { title: "Expenses" };
const SORTS = ["spent_on", "amount", "title"] as const;

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; status?: string; range?: string; from?: string; to?: string; sort?: string; dir?: string; page?: string }> }) {
  const params = await searchParams;
  const context = await requireContext("expenses.view");
  const { supabase, workspace, can } = context;
  const page = pageNumber(params.page), q = searchTerm(params.q);
  const range = resolveRange(params, workspace.timezone);
  const sort = SORTS.find((s) => s === params.sort) ?? "spent_on", ascending = params.dir === "asc";
  let query = supabase.from("expenses").select("id, title, amount, method, spent_on, receipt_path, archived_at, category:expense_categories(name)", { count: "exact" })
    .eq("workspace_id", workspace.id).gte("spent_on", range.from).lte("spent_on", range.to);
  query = params.status === "archived" ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  if (isUuid(params.category)) query = query.eq("category_id", params.category);
  if (q) query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
  const [{ data, count, error }, categories, metrics, total] = await Promise.all([
    query.order(sort, { ascending }).order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    supabase.from("expense_categories").select("id, name").eq("workspace_id", workspace.id).order("name"),
    getMetrics(context, range),
    supabase.from("expenses").select("id", { count: "exact", head: true }).eq("workspace_id", workspace.id),
  ]);
  if ((error && error.code !== "PGRST103") || categories.error) throw new Error("Could not load expenses.");
  const rows = data ?? [];
  const money = (n: number) => formatMoney(n, workspace.currency);
  return (
    <>
      <PageHeader title="Expenses" description={`${formatDate(range.from)} to ${formatDate(range.to)}`}>
        <DateRangeFilter range={range} />
        {can("expenses.write") && <ButtonLink href="/expenses/new"><Plus />Add expense</ButtonLink>}
      </PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_19rem]">
        <Card flush className="order-2 min-w-0 lg:order-1">
          <div className="flex flex-wrap gap-2 p-4">
            <SearchInput placeholder="Search title or description" />
            <FilterSelect name="category" label="Category" all="Any category" options={categories.data.map((c) => ({ value: c.id, label: c.name }))} />
            <FilterSelect name="status" label="Status" all="Current" options={[{ value: "archived", label: "Archived" }]} />
          </div>
          {rows.length ? (
            <>
              <DataTable caption="Expenses" rows={rows} href={can("expenses.write") ? (e) => `/expenses/${e.id}/edit` : undefined} sort={{ path: "/expenses", params, key: sort, ascending }} columns={[
                { header: "Expense", sort: "title", mobile: "title", cell: (e) => <span className="inline-flex max-w-60 items-center gap-1.5"><span className="truncate">{e.title}</span>{e.receipt_path && <Paperclip className="size-3.5 shrink-0 text-muted" aria-label="Has receipt" />}</span> },
                { header: "Category", mobile: "subtitle", cell: (e) => e.category?.name, className: "text-gray-600" },
                { header: "Date", sort: "spent_on", mobile: "subtitle", cell: (e) => formatDate(e.spent_on), className: "whitespace-nowrap text-gray-600" },
                { header: "Paid by", cell: (e) => methodLabel(e.method), className: "whitespace-nowrap text-gray-600" },
                { header: "Amount", sort: "amount", align: "right", mobile: "value", cell: (e) => <>{money(e.amount)}{e.archived_at && <span className="ml-2"><Badge>Archived</Badge></span>}</> },
              ]} />
              <Pagination page={page} total={count ?? 0} path="/expenses" params={params} />
            </>
          ) : total.count ? <EmptyState icon={SearchX} title="No expenses match">Try a wider date range or clear the filters.</EmptyState> : (
            <EmptyState icon={ReceiptText} title="Track your first expense" action={can("expenses.write") && <ButtonLink href="/expenses/new">Add expense</ButtonLink>}>Record what the business spends to see your real net income. You can attach a photo of the receipt.</EmptyState>
          )}
        </Card>
        <Card title="Spending by category" description="All current expenses in these dates" className="order-1 lg:order-2">
          <p className="tabular mb-4 text-xl font-semibold">{money(metrics.expenses)}</p>
          {metrics.expense_categories.length ? <CategoryBars data={metrics.expense_categories} currency={workspace.currency} /> : <p className="text-sm text-muted">Nothing recorded in these dates.</p>}
        </Card>
      </div>
    </>
  );
}
