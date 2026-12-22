import type { Metadata } from "next";
import { Plus, SearchX, Users } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, PAGE_SIZE, pageNumber, Pagination, type Column } from "@/components/ui/data-table";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/display";
import { FilterSelect, SearchInput } from "@/components/ui/filters";
import { requireContext } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { searchTerm } from "@/lib/utils";
import type { CustomerRow } from "@/types/domain";

export const metadata: Metadata = { title: "Customers" };
const SORTS = ["name", "total_purchases", "outstanding", "created_at"] as const;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; balance?: string; sort?: string; dir?: string; page?: string }> }) {
  const params = await searchParams;
  const { supabase, workspace: { id, currency }, can } = await requireContext("customers.view");
  const page = pageNumber(params.page), q = searchTerm(params.q);
  const sort = SORTS.find((s) => s === params.sort) ?? "created_at", ascending = params.dir === "asc";
  let query = supabase.from("customer_overview").select("*", { count: "exact" }).eq("workspace_id", id);
  query = params.status === "archived" ? query.not("archived_at", "is", null) : params.status === "all" ? query : query.is("archived_at", null);
  if (params.balance === "owing") query = query.gt("outstanding", 0);
  if (q) query = query.or(`name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%,company.ilike.%${q}%,tags.cs.{"${q.toLowerCase()}"}`);
  const { data, count, error } = await query.order(sort, { ascending }).order("id").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error && error.code !== "PGRST103") throw new Error("Could not load customers.", { cause: error });
  const rows = (data ?? []) as CustomerRow[];
  const filtered = !!(q || params.status || params.balance);

  const columns: Column<CustomerRow>[] = [
    { header: "Customer", sort: "name", mobile: "title", cell: (c) => c.name },
    { header: "Email", mobile: "subtitle", cell: (c) => c.email ?? "", className: "max-w-52 truncate text-gray-600" },
    { header: "Phone", cell: (c) => c.phone ?? "", className: "whitespace-nowrap text-gray-600" },
    ...(can("payments.view") ? [{ header: "Total purchases", sort: "total_purchases", align: "right", cell: (c) => formatMoney(c.total_purchases, currency) } satisfies Column<CustomerRow>] : []),
    { header: "Outstanding", sort: "outstanding", align: "right", mobile: "value", cell: (c) => c.outstanding > 0 ? formatMoney(c.outstanding, currency) : <span className="text-muted">{formatMoney(0, currency)}</span> },
    { header: "Added", sort: "created_at", cell: (c) => formatDate(c.created_at), className: "whitespace-nowrap text-gray-600" },
    { header: "Status", cell: (c) => c.archived_at ? <Badge>Archived</Badge> : <Badge tone="green">Active</Badge> },
  ];
  return (
    <>
      <PageHeader title="Customers" description="Everyone you do business with">{can("customers.write") && <ButtonLink href="/customers/new"><Plus />Add customer</ButtonLink>}</PageHeader>
      <Card flush>
        <div className="flex flex-wrap gap-2 p-4">
          <SearchInput placeholder="Search name, email, phone, tag" />
          <FilterSelect name="status" label="Status" options={[{ value: "", label: "Active" }, { value: "archived", label: "Archived" }, { value: "all", label: "Active and archived" }]} />
          <FilterSelect name="balance" label="Balance" all="Any balance" options={[{ value: "owing", label: "Owes you money" }]} />
        </div>
        {rows.length ? (
          <>
            <DataTable caption="Customers" rows={rows} columns={columns} href={(c) => `/customers/${c.id}`} sort={{ path: "/customers", params, key: sort, ascending }} />
            <Pagination page={page} total={count ?? 0} path="/customers" params={params} />
          </>
        ) : filtered || page > 1 ? <EmptyState icon={SearchX} title="No customers match" action={<ButtonLink href="/customers" variant="secondary" size="sm">Clear filters</ButtonLink>} /> : (
          <EmptyState icon={Users} title="Add your first customer" action={can("customers.write") && <ButtonLink href="/customers/new">Add customer</ButtonLink>}>Keep contact details, invoices and payment history for each customer in one place.</EmptyState>
        )}
      </Card>
    </>
  );
}
