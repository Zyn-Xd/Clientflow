import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CircleDollarSign, FilePlus2, FileText, ReceiptText, Scale, UserPlus, Users, WalletCards } from "lucide-react";
import { RevenueChart, SalesChart } from "@/components/charts/charts";
import { CategoryBars, SeriesTable, StatTile, StatusBreakdown } from "@/components/charts/static";
import { ActivityList, ACTIVITY_COLUMNS } from "@/components/app/activity";
import { Checklist } from "@/components/app/checklist";
import { ButtonLink } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, StatusBadge } from "@/components/ui/display";
import { DateRangeFilter } from "@/components/ui/filters";
import { requireContext } from "@/lib/auth";
import { formatDate, resolveRange, type DateRange } from "@/lib/dates";
import { getMetrics } from "@/lib/metrics";
import { formatMoney } from "@/lib/money";
import { methodLabel } from "@/lib/options";
import type { CustomerRow, InvoiceRow, PaymentRow } from "@/types/domain";

export const metadata: Metadata = { title: "Overview" };

const all = (href: string) => <Link href={href} className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-700 hover:underline">View all<ArrowRight className="size-3.5" aria-hidden /></Link>;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  const context = await requireContext();
  const { workspace, supabase, can, today, user } = context;
  const range = resolveRange(await searchParams, workspace.timezone);
  const seesMoney = can("reports.view");

  const [due, customers, payments, activity, profile, customerCount, invoiceCount, sentCount] = await Promise.all([
    supabase.from("invoice_overview").select("*").eq("workspace_id", workspace.id).in("status", ["sent", "partially_paid", "overdue"]).order("due_date").limit(6),
    supabase.from("customer_overview").select("*").eq("workspace_id", workspace.id).is("archived_at", null).order("created_at", { ascending: false }).limit(5),
    can("payments.view") ? supabase.from("payment_overview").select("*").eq("workspace_id", workspace.id).eq("status", "successful").order("paid_on", { ascending: false }).order("created_at", { ascending: false }).limit(6) : null,
    can("activity.view") ? supabase.from("activity_logs").select(ACTIVITY_COLUMNS).eq("workspace_id", workspace.id).order("id", { ascending: false }).limit(6) : null,
    supabase.from("profiles").select("full_name").eq("id", user.id).single(),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("workspace_id", workspace.id),
    supabase.from("invoices").select("id", { count: "exact", head: true }).eq("workspace_id", workspace.id),
    supabase.from("invoices").select("id", { count: "exact", head: true }).eq("workspace_id", workspace.id).not("sent_at", "is", null),
  ]);
  if (due.error || customers.error) throw new Error("Could not load the overview.");

  const steps = [
    { label: "Complete your business details", hint: "Address and logo for your invoices", href: "/settings", done: !!workspace.address },
    { label: "Add your first customer", hint: "A name is enough to start", href: "/customers/new", done: !!customerCount.count },
    { label: "Create an invoice", hint: "Totals are worked out for you", href: "/invoices/new", done: !!invoiceCount.count },
    { label: "Send it", hint: "By email, link or PDF", href: "/invoices", done: !!sentCount.count },
  ];
  const showChecklist = !workspace.checklist_dismissed_at && can("settings.manage") && steps.some((s) => !s.done);

  return (
    <>
      <PageHeader title="Overview" description={seesMoney ? `${formatDate(range.from)} to ${formatDate(range.to)}` : workspace.name}>
        {seesMoney && <DateRangeFilter range={range} />}
      </PageHeader>
      {showChecklist && <Checklist name={profile.data?.full_name.split(" ")[0] ?? ""} steps={steps} canDismiss />}
      {seesMoney && <Money context={context} range={range} />}

      <nav aria-label="Quick actions" className="my-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {can("customers.write") && <ButtonLink href="/customers/new" variant="secondary"><UserPlus />Add customer</ButtonLink>}
        {can("invoices.write") && <ButtonLink href="/invoices/new" variant="secondary"><FilePlus2 />Create invoice</ButtonLink>}
        {can("payments.write") && <ButtonLink href="/payments/new" variant="secondary"><WalletCards />Record payment</ButtonLink>}
        {can("expenses.write") && <ButtonLink href="/expenses/new" variant="secondary"><ReceiptText />Add expense</ButtonLink>}
      </nav>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="Outstanding invoices" description="Earliest due date first" action={all("/invoices")} flush>
          {due.data.length ? (
            <ul className="divide-y divide-gray-100 border-t border-gray-100">
              {(due.data as InvoiceRow[]).map((i) => (
                <li key={i.id}><Link href={`/invoices/${i.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50">
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{i.customer_name}</span><span className="text-[13px] text-muted">{i.number} · {i.due_date === today ? "due today" : `due ${formatDate(i.due_date)}`}</span></span>
                  <span className="tabular flex flex-col items-end gap-1 font-medium">{formatMoney(i.balance, i.currency)}<StatusBadge status={i.status} /></span>
                </Link></li>
              ))}
            </ul>
          ) : <EmptyState icon={FileText} title="Nothing outstanding">Invoices you have sent and are waiting on will show here.</EmptyState>}
        </Card>
        {payments && (
          <Card title="Recent transactions" action={all("/payments")} flush>
            {payments.data?.length ? (
              <ul className="divide-y divide-gray-100 border-t border-gray-100">
                {(payments.data as PaymentRow[]).map((p) => (
                  <li key={p.id}><Link href={`/payments/${p.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50">
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.customer_name ?? "Walk-in sale"}</span><span className="text-[13px] text-muted">{p.invoice_number ?? "Direct sale"} · {methodLabel(p.method)}</span></span>
                    <span className="tabular text-right font-medium">{formatMoney(p.amount, p.currency)}<span className="block text-[13px] font-normal text-muted">{formatDate(p.paid_on)}</span></span>
                  </Link></li>
                ))}
              </ul>
            ) : <EmptyState icon={WalletCards} title="No payments yet">Record a sale or a payment on an invoice and it will appear here.</EmptyState>}
          </Card>
        )}
        <Card title="Recent customers" action={all("/customers")} flush>
          {customers.data.length ? (
            <ul className="divide-y divide-gray-100 border-t border-gray-100">
              {(customers.data as CustomerRow[]).map((c) => (
                <li key={c.id}><Link href={`/customers/${c.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50"><span className="min-w-0 flex-1"><span className="block truncate font-medium">{c.name}</span><span className="text-[13px] text-muted">{c.company ?? c.email ?? c.phone ?? "No contact details"}</span></span><span className="text-[13px] text-muted">{formatDate(c.created_at)}</span></Link></li>
              ))}
            </ul>
          ) : <EmptyState icon={Users} title="No customers yet" action={can("customers.write") && <ButtonLink href="/customers/new" size="sm">Add customer</ButtonLink>} />}
        </Card>
        {activity?.data && <Card title="Recent activity"><ActivityList items={activity.data} timezone={workspace.timezone} /></Card>}
      </div>
    </>
  );
}

async function Money({ context, range }: { context: Awaited<ReturnType<typeof requireContext>>; range: DateRange }) {
  const { workspace: { currency } } = context;
  const m = await getMetrics(context, range);
  const net = m.revenue - m.expenses, money = (n: number) => formatMoney(n, currency);
  const chart = { data: m.series, bucket: m.bucket, currency };
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile label="Total revenue" icon={CircleDollarSign} value={money(m.revenue)} change={{ current: m.revenue, previous: m.revenue_prev }} />
        <StatTile label="Total expenses" icon={ReceiptText} value={money(m.expenses)} change={{ current: m.expenses, previous: m.expenses_prev }} upIsGood={false} />
        <StatTile label="Outstanding invoices" icon={FileText} value={money(m.outstanding)} note={<>{m.outstanding_count} unpaid as of today{m.overdue_count > 0 && <>, <span className="font-medium text-red-700">{m.overdue_count} overdue</span></>}</>} />
        <StatTile label="Net income" icon={Scale} value={money(net)} change={{ current: net, previous: m.revenue_prev - m.expenses_prev }} note="Revenue minus expenses" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Revenue over time" description="Payments received, by payment date" className="lg:col-span-2">
          <RevenueChart {...chart} /><SeriesTable {...chart} columns={[{ key: "revenue", label: "Revenue" }]} />
        </Card>
        <Card title="Expense breakdown">
          {m.expense_categories.length ? <CategoryBars data={m.expense_categories} currency={currency} /> : <EmptyState icon={ReceiptText} title="No expenses in this period" />}
        </Card>
        <Card title="Sales performance" description="Invoiced compared with collected" className="lg:col-span-2">
          <SalesChart {...chart} /><SeriesTable {...chart} columns={[{ key: "invoiced", label: "Invoiced" }, { key: "revenue", label: "Collected" }]} />
        </Card>
        <Card title="Invoice payment status" description="Invoices issued in this period">
          {m.invoice_status.length ? <StatusBreakdown data={m.invoice_status} currency={currency} /> : <EmptyState icon={FileText} title="No invoices issued in this period" />}
        </Card>
      </div>
    </>
  );
}
