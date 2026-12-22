import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleAlert, CircleCheck, Clock, Download } from "lucide-react";
import { InvoiceSheet } from "@/components/invoice-sheet";
import { PayForm } from "@/components/pay-form";
import { PrintButton } from "@/components/print-button";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/display";
import { flutterwaveConfig } from "@/lib/env";
import { balanceOf, getSharedInvoice } from "@/lib/invoice-document";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false }, referrer: "no-referrer" };

const NOTICES: Record<string, { tone: string; icon: typeof Clock; text: string }> = {
  confirmed: { tone: "border-brand-600/30 bg-brand-50 text-brand-800", icon: CircleCheck, text: "Payment confirmed. Thank you." },
  pending: { tone: "border-amber-300 bg-amber-50 text-amber-900", icon: Clock, text: "Your payment is still being confirmed. This page will show it once it is; please do not pay again yet." },
  failed: { tone: "border-red-200 bg-red-50 text-red-800", icon: CircleAlert, text: "That payment did not go through. You can try again." },
  cancelled: { tone: "border-line bg-white text-gray-700", icon: CircleAlert, text: "Payment was not completed." },
  review: { tone: "border-amber-300 bg-amber-50 text-amber-900", icon: Clock, text: "We received a payment that needs checking. The business has been told; contact them before paying again." },
};

export default async function SharedInvoicePage({ params, searchParams }: PageProps<"/i/[token]">) {
  const { token } = await params;
  const { payment } = await searchParams;
  const invoice = await getSharedInvoice(token);
  if (!invoice) notFound();
  const config = flutterwaveConfig(), balance = balanceOf(invoice);
  const payable = !!config && balance > 0 && !invoice.business.is_demo && (config.mode === "test" || invoice.has_subaccount);
  // "confirmed" comes from the address bar, so only show it when the record agrees
  const notice = typeof payment === "string" && (payment !== "confirmed" || invoice.amount_paid > 0) ? NOTICES[payment] : undefined;
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10 print:p-0">
      <h1 className="sr-only">Invoice {invoice.number} from {invoice.business.name}</h1>
      {notice && <div role="status" className={cn("mb-4 flex items-center gap-3 rounded-xl border p-4 text-sm print:hidden", notice.tone)}><notice.icon className="size-5 shrink-0" aria-hidden />{notice.text}</div>}
      <div className={cn("grid items-start gap-4 print:block", payable && "lg:grid-cols-[1fr_20rem]")}>
        <div className={payable ? "order-2 lg:order-1" : ""}>
          <div className="mb-4 flex justify-end gap-2 print:hidden"><a href={`/i/${token}/pdf`} download className={buttonClass({ variant: "secondary" })}><Download aria-hidden />Download PDF</a><PrintButton /></div>
          <InvoiceSheet invoice={invoice} />
        </div>
        {payable && <div className="order-1 lg:sticky lg:top-6 lg:order-2 lg:mt-14 print:hidden"><Card title={`${formatMoney(balance, invoice.currency)} due`}><PayForm token={token} email={invoice.bill_to.email ?? ""} amount={formatMoney(balance, invoice.currency)} test={config.mode === "test"} /></Card></div>}
      </div>
    </main>
  );
}
