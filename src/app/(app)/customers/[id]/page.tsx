import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FilePlus2, FileText, WalletCards } from "lucide-react";
import { ActivityList, ACTIVITY_COLUMNS } from "@/components/app/activity";
import { BackLink } from "@/components/app/back-link";
import { ArchiveCustomerButton } from "@/components/app/customer-form";
import { ButtonLink } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Badge, Card, Details, EmptyState, PageHeader, StatusBadge } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { methodLabel } from "@/lib/options";
import { isUuid } from "@/lib/utils";
import type { CustomerRow, InvoiceRow, PaymentRow } from "@/types/domain";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: PageProps<"/customers/[id]">) {
  const { id } = await params;
  const { supabase, workspace, can } = await requireContext("customers.view");
  if (!isUuid(id)) notFound();
  const [overview, record, invoices, payments, activity] = await Promise.all([
    supabase.from("customer_overview").select("*").eq("id", id).eq("workspace_id", workspace.id).maybeSingle(),
    supabase.from("customers").select("address, notes").eq("id", id).eq("workspace_id", workspace.id).maybeSingle(),
    supabase.from("invoice_overview").select("*", { count: "exact" }).eq("customer_id", id).eq("workspace_id", workspace.id).order("issue_date", { ascending: false }).order("number", { ascending: false }).limit(10),
    can("payments.view") ? supabase.from("payment_overview").select("*").eq("customer_id", id).eq("workspace_id", workspace.id).order("paid_on", { ascending: false }).limit(10) : null,
    can("activity.view") ? supabase.from("activity_logs").select(ACTIVITY_COLUMNS).eq("customer_id", id).eq("workspace_id", workspace.id).order("id", { ascending: false }).limit(10) : null,
  ]);
  if (overview.error || invoices.error) throw new Error("Could not load this customer.");
  const c = overview.data as CustomerRow | null;
  if (!c) notFound();
  const money = (n: number) => formatMoney(n, workspace.currency);
  const invoiceRows = invoices.data as InvoiceRow[];
  return (
    <>
      <PageHeader back={<BackLink href="/customers">Customers</BackLink>} title={<span className="flex flex-wrap items-center gap-3">{c.name}{c.archived_at && <Badge>Archived</Badge>}</span>} description={c.company}>
        {can("customers.archive") && <ArchiveCustomerButton id={id} name={c.name} archived={!!c.archived_at} />}
        {can("customers.write") && <ButtonLink href={`/customers/${id}/edit`} variant="secondary">Edit</ButtonLink>}
        {can("invoices.write") && !c.archived_at && <ButtonLink href={`/invoices/new?customer=${id}`}><FilePlus2 />Create invoice</ButtonLink>}
      </PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="grid grid-cols-2 divide-x divide-line rounded-xl border border-line bg-white shadow-card sm:grid-cols-3">
            {([[can("payments.view") ? "Total purchases" : null, money(c.total_purchases)], ["Outstanding", money(c.outstanding)], ["Invoices", String(invoices.count ?? 0)]] as const).filter(([l]) => l).map(([label, value]) => (
              <div key={label} className="p-4 sm:p-5"><p className="text-[13px] text-muted">{label}</p><p className="tabular mt-1 text-lg font-semibold">{value}</p></div>
            ))}
          </div>
          <Card title="Invoices" flush action={(invoices.count ?? 0) > 10 && <Link className="text-[13px] font-medium text-brand-700 hover:underline" href={`/invoices?customer=${id}`}>View all {invoices.count}</Link>}>
            {invoiceRows.length ? <DataTable caption={`Invoices for ${c.name}`} rows={invoiceRows} href={(i) => `/invoices/${i.id}`} columns={[
              { header: "Number", mobile: "title", cell: (i) => i.number },
              { header: "Issued", mobile: "subtitle", cell: (i) => formatDate(i.issue_date) },
              { header: "Status", mobile: "badge", cell: (i) => <StatusBadge status={i.status} /> },
              { header: "Total", align: "right", mobile: "value", cell: (i) => money(i.total) },
              { header: "Balance", align: "right", cell: (i) => money(i.balance) },
            ]} /> : <EmptyState icon={FileText} title="No invoices yet" />}
          </Card>
          {payments && (
            <Card title="Payment history" flush>
              {payments.data?.length ? <DataTable caption={`Payments from ${c.name}`} rows={payments.data as PaymentRow[]} href={(p) => `/payments/${p.id}`} columns={[
                { header: "Date", mobile: "title", cell: (p) => formatDate(p.paid_on) },
                { header: "For", mobile: "subtitle", cell: (p) => p.invoice_number ?? "Direct sale" },
                { header: "Method", cell: (p) => methodLabel(p.method) },
                { header: "Status", mobile: "badge", cell: (p) => p.status === "voided" ? <Badge tone="red">Voided</Badge> : <Badge tone="green">Received</Badge> },
                { header: "Amount", align: "right", mobile: "value", cell: (p) => money(p.amount) },
              ]} /> : <EmptyState icon={WalletCards} title="No payments yet" />}
            </Card>
          )}
        </div>
        <div className="space-y-4">
          <Card title="Contact details">
            <Details items={[
              ["Email", c.email && <a href={`mailto:${c.email}`} className="text-brand-700 hover:underline">{c.email}</a>],
              ["Phone", c.phone && <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="text-brand-700 hover:underline">{c.phone}</a>],
              ["Address", record.data?.address], ["Added", formatDate(c.created_at)],
              ["Tags", c.tags.length ? <span className="flex flex-wrap justify-end gap-1">{c.tags.map((t) => <Badge key={t}>{t}</Badge>)}</span> : null],
            ]} />
          </Card>
          <Card title="Internal notes"><p className="text-sm whitespace-pre-line text-gray-700">{record.data?.notes || <span className="text-muted">No notes. Edit the customer to add some.</span>}</p></Card>
          {activity?.data && <Card title="Activity"><ActivityList items={activity.data} timezone={workspace.timezone} /></Card>}
        </div>
      </div>
    </>
  );
}
