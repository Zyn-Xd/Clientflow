import type { Metadata } from "next";
import { Plus, SearchX, WalletCards } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, PAGE_SIZE, pageNumber, Pagination } from "@/components/ui/data-table";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/display";
import { DateRangeFilter, FilterSelect, SearchInput } from "@/components/ui/filters";
import { requireContext } from "@/lib/auth";
import { formatDate, resolveRange } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { methodLabel, PAYMENT_METHODS } from "@/lib/options";
import { searchTerm } from "@/lib/utils";
import type { PaymentMethod, PaymentRow } from "@/types/domain";

export const metadata: Metadata = { title: "Payments" };
const SORTS = ["paid_on", "amount", "customer_name"] as const;
const METHODS = [...PAYMENT_METHODS, { value: "online", label: "Online" }];

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ q?: string; method?: string; source?: string; range?: string; from?: string; to?: string; sort?: string; dir?: string; page?: string }> }) {
  const params = await searchParams;
  const { supabase, workspace, can } = await requireContext("payments.view");
  const page = pageNumber(params.page), q = searchTerm(params.q);
  const range = params.range ? resolveRange(params, workspace.timezone) : null;
  const sort = SORTS.find((s) => s === params.sort) ?? "paid_on", ascending = params.dir === "asc";
  let query = supabase.from("payment_overview").select("*", { count: "exact" }).eq("workspace_id", workspace.id);
  if (METHODS.some((m) => m.value === params.method)) query = query.eq("method", params.method as PaymentMethod);
  if (params.source === "manual" || params.source === "provider") query = query.eq("source", params.source);
  if (params.source === "voided") query = query.eq("status", "voided");
  if (range) query = query.gte("paid_on", range.from).lte("paid_on", range.to);
  if (q) query = query.or(`reference.ilike.%${q}%,customer_name.ilike.%${q}%,invoice_number.ilike.%${q}%`);
  const { data, count, error } = await query.order(sort, { ascending }).order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error && error.code !== "PGRST103") throw new Error("Could not load payments.", { cause: error });
  const rows = (data ?? []) as PaymentRow[];
  const filtered = !!(q || params.method || params.source || range);
  return (
    <>
      <PageHeader title="Payments" description="Money received, on invoices and from direct sales">{can("payments.write") && <ButtonLink href="/payments/new"><Plus />Record payment</ButtonLink>}</PageHeader>
      <Card flush>
        <div className="flex flex-wrap gap-2 p-4">
          <SearchInput placeholder="Search reference, customer, invoice" />
          <FilterSelect name="method" label="Method" all="Any method" options={METHODS} />
          <FilterSelect name="source" label="Source" all="Any source" options={[{ value: "manual", label: "Recorded by hand" }, { value: "provider", label: "Confirmed online" }, { value: "voided", label: "Voided" }]} />
          <DateRangeFilter range={range} all="Any date" />
        </div>
        {rows.length ? (
          <>
            <DataTable caption="Payments" rows={rows} href={(p) => `/payments/${p.id}`} sort={{ path: "/payments", params, key: sort, ascending }} columns={[
              { header: "Date", sort: "paid_on", mobile: "subtitle", cell: (p) => formatDate(p.paid_on), className: "whitespace-nowrap" },
              { header: "Customer", sort: "customer_name", mobile: "title", cell: (p) => p.customer_name ?? "Walk-in sale", className: "max-w-48 truncate" },
              { header: "For", mobile: "subtitle", cell: (p) => p.invoice_number ?? "Direct sale" },
              { header: "Method", cell: (p) => methodLabel(p.method), className: "whitespace-nowrap text-gray-600" },
              { header: "Reference", cell: (p) => p.reference ?? "", className: "max-w-40 truncate text-gray-600" },
              { header: "Status", mobile: "badge", cell: (p) => p.status === "voided" ? <Badge tone="red">Voided</Badge> : p.source === "provider" ? <Badge tone="green">Confirmed online</Badge> : <Badge>Recorded by hand</Badge> },
              { header: "Amount", sort: "amount", align: "right", mobile: "value", cell: (p) => <span className={p.status === "voided" ? "text-muted line-through" : ""}>{formatMoney(p.amount, p.currency)}</span> },
            ]} />
            <Pagination page={page} total={count ?? 0} path="/payments" params={params} />
          </>
        ) : filtered || page > 1 ? <EmptyState icon={SearchX} title="No payments match" action={<ButtonLink href="/payments" variant="secondary" size="sm">Clear filters</ButtonLink>} /> : (
          <EmptyState icon={WalletCards} title="No payments yet" action={can("payments.write") && <ButtonLink href="/payments/new">Record payment</ButtonLink>}>Record transfers, cash and card payments. Part payments update the invoice balance for you.</EmptyState>
        )}
      </Card>
    </>
  );
}
