import type { Metadata } from "next";
import { InvoiceSettingsForm } from "@/components/app/settings-forms";
import { requireContext } from "@/lib/auth";

export const metadata: Metadata = { title: "Invoice settings" };

export default async function InvoiceSettingsPage() {
  const { settings: s } = await requireContext("settings.manage");
  return <InvoiceSettingsForm values={{ invoicePrefix: s.invoice_prefix, nextInvoiceNumber: String(s.next_invoice_number), defaultDueDays: String(s.default_due_days), defaultTaxRate: String(s.default_tax_rate), defaultPaymentInstructions: s.default_payment_instructions ?? "", invoiceFooter: s.invoice_footer ?? "" }} />;
}
