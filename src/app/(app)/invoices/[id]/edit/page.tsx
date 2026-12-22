import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/app/back-link";
import { InvoiceForm } from "@/components/app/invoice-form";
import { PageHeader } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { customerOptions } from "@/lib/customer-options";
import { getInvoiceDocument } from "@/lib/invoice-document";
import { toDecimalString } from "@/lib/money";

export const metadata: Metadata = { title: "Edit invoice" };

export default async function EditInvoicePage({ params }: PageProps<"/invoices/[id]/edit">) {
  const { id } = await params;
  const context = await requireContext("invoices.write");
  const found = await getInvoiceDocument(context.supabase, context.workspace, id);
  if (!found) notFound();
  const { invoice, document: d } = found;
  if (!["draft", "sent"].includes(invoice.status) || invoice.amount_paid > 0) redirect(`/invoices/${id}`);
  return (
    <>
      <PageHeader back={<BackLink href={`/invoices/${id}`}>{d.number}</BackLink>} title={`Edit ${d.number}`} description={invoice.status === "sent" ? "This invoice has been sent. Changes show on its share link straight away." : undefined} />
      <InvoiceForm id={id} currency={d.currency} customers={await customerOptions(context, invoice.customer_id)} values={{
        customerId: invoice.customer_id, issueDate: d.issue_date, dueDate: d.due_date, discountType: invoice.discount_type,
        discountValue: invoice.discount_type === "fixed" ? toDecimalString(invoice.discount_value, d.currency) : invoice.discount_type === "percent" ? String(invoice.discount_value) : "",
        taxRate: String(d.tax_rate), notes: d.notes ?? "", paymentInstructions: d.payment_instructions ?? "",
        items: d.items.map((i) => ({ description: i.description, quantity: String(i.quantity), unitPrice: toDecimalString(i.unit_price, d.currency) })),
      }} />
    </>
  );
}
