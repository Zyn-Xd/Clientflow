import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WalletCards } from "lucide-react";
import { ActivityList, ACTIVITY_COLUMNS } from "@/components/app/activity";
import { BackLink } from "@/components/app/back-link";
import { InvoiceActions } from "@/components/app/invoice-actions";
import { InvoiceSheet } from "@/components/invoice-sheet";
import { ButtonLink } from "@/components/ui/button";
import { Badge, Card, Details, PageHeader, StatusBadge } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { appUrl, emailConfig } from "@/lib/env";
import { balanceOf, getInvoiceDocument } from "@/lib/invoice-document";
import { formatMoney } from "@/lib/money";
import { methodLabel } from "@/lib/options";
import type { PaymentRow } from "@/types/domain";

export const metadata: Metadata = { title: "Invoice" };

export default async function InvoicePage({ params }: PageProps<"/invoices/[id]">) {
  const { id } = await params;
  const { supabase, workspace, can } = await requireContext("invoices.view");
  const found = await getInvoiceDocument(supabase, workspace, id);
  if (!found) notFound();
  const { document: d, invoice } = found;
  const [payments, activity] = await Promise.all([
    can("payments.view") ? supabase.from("payment_overview").select("*").eq("invoice_id", id).eq("workspace_id", workspace.id).order("created_at") : null,
    can("activity.view") ? supabase.from("activity_logs").select(ACTIVITY_COLUMNS).eq("entity_id", id).eq("workspace_id", workspace.id).order("id", { ascending: false }).limit(20) : null,
  ]);
  const money = (n: number) => formatMoney(n, d.currency);
  const balance = balanceOf(d), open = ["sent", "partially_paid", "overdue"].includes(d.status);
  const editable = can("invoices.write") && ["draft", "sent"].includes(invoice.status) && invoice.amount_paid === 0;
  return (
    <>
      <div className="print:hidden">
        <PageHeader back={<BackLink href="/invoices">Invoices</BackLink>} title={<span className="flex flex-wrap items-center gap-3">{d.number}<StatusBadge status={d.status} /></span>} description={<Link href={`/customers/${invoice.customer_id}`} className="hover:text-ink hover:underline">{d.bill_to.name}</Link>}>
          {editable && <ButtonLink href={`/invoices/${id}/edit`} variant="secondary">Edit</ButtonLink>}
          <InvoiceActions id={id} number={d.number} status={d.status} shareUrl={`${appUrl()}/i/${invoice.public_token}`} recipient={d.bill_to.email} emailReady={!!emailConfig() && !workspace.is_demo} canWrite={can("invoices.write")} canCancel={can("invoices.cancel")}
            shareText={`Hello ${d.bill_to.name}, here is invoice ${d.number} from ${workspace.name} for ${money(balance || d.total)}, due ${formatDate(d.due_date)}:`} />
          {open && can("payments.write") && <ButtonLink href={`/payments/new?invoice=${id}`}><WalletCards />Record payment</ButtonLink>}
        </PageHeader>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_19rem] print:block">
        <InvoiceSheet invoice={d} />
        <div className="space-y-4 print:hidden">
          <Card title="Payment"><Details items={[["Total", money(d.total)], ["Paid", money(d.amount_paid)], ["Balance", <strong key="b" className="font-semibold">{money(balance)}</strong>]]} />
            {d.amount_paid > d.total && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-[13px] text-amber-900">Overpaid by {money(d.amount_paid - d.total)}. You may need to refund the difference.</p>}
          </Card>
          {!!payments?.data?.length && (
            <Card title="Payments received" flush>
              <ul className="divide-y divide-gray-100 border-t border-gray-100">
                {(payments.data as PaymentRow[]).map((p) => (
                  <li key={p.id}><Link href={`/payments/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-gray-50"><span className="text-[13px]">{formatDate(p.paid_on)}<span className="block text-muted">{p.source === "provider" ? "Confirmed online" : `Recorded by hand, ${methodLabel(p.method).toLowerCase()}`}</span></span><span className="tabular text-right font-medium">{money(p.amount)}{p.status === "voided" && <span className="mt-0.5 block"><Badge tone="red">Voided</Badge></span>}</span></Link></li>
                ))}
              </ul>
            </Card>
          )}
          {activity?.data && <Card title="Activity"><ActivityList items={activity.data} timezone={workspace.timezone} /></Card>}
        </div>
      </div>
    </>
  );
}
