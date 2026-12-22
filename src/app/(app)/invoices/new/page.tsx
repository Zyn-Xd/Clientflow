import type { Metadata } from "next";
import { UserPlus } from "lucide-react";
import { BackLink } from "@/components/app/back-link";
import { InvoiceForm } from "@/components/app/invoice-form";
import { ButtonLink } from "@/components/ui/button";
import { Card, EmptyState, PageHeader } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { customerOptions } from "@/lib/customer-options";
import { addDays } from "@/lib/dates";

export const metadata: Metadata = { title: "Create invoice" };

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const context = await requireContext("invoices.write");
  const { workspace, settings, today } = context;
  const { customer } = await searchParams;
  const customers = await customerOptions(context);
  return (
    <>
      <PageHeader back={<BackLink href="/invoices">Invoices</BackLink>} title="Create invoice" description="It is saved as a draft until you send it" />
      {customers.length ? (
        <InvoiceForm currency={workspace.currency} customers={customers} values={{
          customerId: customers.some((c) => c.id === customer) ? customer! : "", issueDate: today, dueDate: addDays(today, settings.default_due_days), discountType: "none", discountValue: "",
          taxRate: String(settings.default_tax_rate), notes: "", paymentInstructions: settings.default_payment_instructions ?? "", items: [{ description: "", quantity: "1", unitPrice: "" }],
        }} />
      ) : <Card flush><EmptyState icon={UserPlus} title="Add a customer first" action={<ButtonLink href="/customers/new">Add customer</ButtonLink>}>Every invoice is billed to someone. A name is enough to get started.</EmptyState></Card>}
    </>
  );
}
