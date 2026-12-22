import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/app/back-link";
import { VoidPaymentButton } from "@/components/app/payment-form";
import { Badge, Card, Details, PageHeader } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { methodLabel } from "@/lib/options";
import { isUuid } from "@/lib/utils";
import type { PaymentRow } from "@/types/domain";

export const metadata: Metadata = { title: "Payment" };
const link = "text-brand-700 hover:underline";

export default async function PaymentPage({ params }: PageProps<"/payments/[id]">) {
  const { id } = await params;
  const { supabase, workspace, can } = await requireContext("payments.view");
  if (!isUuid(id)) notFound();
  const { data, error } = await supabase.from("payment_overview").select("*").eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
  if (error) throw new Error("Could not load this payment.", { cause: error });
  const p = data as PaymentRow | null;
  if (!p) notFound();
  const { data: author } = p.created_by ? await supabase.from("profiles").select("full_name, email").eq("id", p.created_by).maybeSingle() : { data: null };
  const voided = p.status === "voided", online = p.source === "provider";
  return (
    <>
      <PageHeader back={<BackLink href="/payments">Payments</BackLink>} title={<span className="flex flex-wrap items-center gap-3">{formatMoney(p.amount, p.currency)}{voided ? <Badge tone="red">Voided</Badge> : <Badge tone="green">Received</Badge>}</span>} description={`${p.customer_name ?? "Walk-in sale"}, ${formatDate(p.paid_on)}`}>
        {can("payments.write") && !voided && !online && <VoidPaymentButton id={id} onInvoice={!!p.invoice_id} />}
      </PageHeader>
      <div className="max-w-2xl">
        <Card>
          <Details items={[
            ["Customer", p.customer_id ? <Link className={link} href={`/customers/${p.customer_id}`}>{p.customer_name}</Link> : "Walk-in or not recorded"],
            ["Invoice", p.invoice_id ? <Link className={link} href={`/invoices/${p.invoice_id}`}>{p.invoice_number}</Link> : "Direct sale"],
            ["Method", methodLabel(p.method)],
            ["How we know", online ? "Confirmed by Flutterwave" : "Recorded by hand by your team"],
            ["Reference", p.reference],
            ...(online ? [["Flutterwave transaction", p.provider_transaction_id] as [string, string | null]] : []),
            ["Date received", formatDate(p.paid_on)],
            ["Recorded", `${formatDateTime(p.created_at, workspace.timezone)}${author ? `\nby ${author.full_name || author.email}` : ""}`],
            ["Notes", p.notes],
            ...(voided ? [["Voided", `${formatDateTime(p.voided_at!, workspace.timezone)}${p.void_reason ? `\n${p.void_reason}` : ""}`] as [string, string]] : []),
          ]} />
        </Card>
      </div>
    </>
  );
}
