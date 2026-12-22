import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import { BackLink } from "@/components/app/back-link";
import { PaymentForm } from "@/components/app/payment-form";
import { PageHeader } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { customerOptions } from "@/lib/customer-options";
import type { InvoiceRow } from "@/types/domain";

export const metadata: Metadata = { title: "Record payment" };

export default async function NewPaymentPage({ searchParams }: { searchParams: Promise<{ invoice?: string }> }) {
  const context = await requireContext("payments.write");
  const { supabase, workspace, today } = context;
  const [{ invoice }, customers, { data, error }] = await Promise.all([
    searchParams, customerOptions(context),
    supabase.from("invoice_overview").select("id, number, customer_name, balance").eq("workspace_id", workspace.id).in("status", ["sent", "partially_paid", "overdue"]).order("due_date").limit(1000),
  ]);
  if (error) throw new Error("Could not load invoices.", { cause: error });
  return (
    <>
      <PageHeader back={<BackLink href="/payments">Payments</BackLink>} title="Record payment" description="For money you have already received" />
      {/* one key per visit: resubmitting this form can never create a second payment */}
      <PaymentForm invoices={data as Pick<InvoiceRow, "id" | "number" | "customer_name" | "balance">[]} customers={customers} currency={workspace.currency} today={today} initialInvoice={invoice} idempotencyKey={randomUUID()} />
    </>
  );
}
