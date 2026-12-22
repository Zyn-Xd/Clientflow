"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/dialog";
import { Card } from "@/components/ui/display";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { useActionForm } from "@/hooks/use-action-form";
import { recordPayment, voidPayment } from "@/lib/actions/payments";
import { formatMoney, parseMoney, toDecimalString } from "@/lib/money";
import { PAYMENT_METHODS } from "@/lib/options";
import { paymentSchema } from "@/lib/validations";

type OpenInvoice = { id: string; number: string; customer_name: string; balance: number };
type Values = { invoiceId: string; customerId: string; amount: string; method: string; reference: string; paidOn: string; notes: string; idempotencyKey: string };

export function PaymentForm({ invoices, customers, currency, today, initialInvoice, idempotencyKey }: {
  invoices: OpenInvoice[]; customers: { id: string; name: string }[]; currency: string; today: string; initialInvoice?: string; idempotencyKey: string;
}) {
  const router = useRouter();
  const initial = invoices.find((i) => i.id === initialInvoice);
  const { register, control, setValue, submit, errors, formError, submitting } = useActionForm<Values, { id: string; invoiceId: string | null }>({
    schema: paymentSchema, action: recordPayment,
    defaultValues: { invoiceId: initial?.id ?? "", customerId: "", amount: initial ? toDecimalString(initial.balance, currency) : "", method: "bank_transfer", reference: "", paidOn: today, notes: "", idempotencyKey },
    onSuccess: ({ id, invoiceId }) => { toast.success("Payment recorded"); router.push(invoiceId ? `/invoices/${invoiceId}` : `/payments/${id}`); },
  });
  const [invoiceId, amount] = useWatch({ control, name: ["invoiceId", "amount"] });
  const invoice = invoices.find((i) => i.id === invoiceId);
  const remaining = invoice ? invoice.balance - (parseMoney(amount, currency) ?? 0) : null;
  return (
    <form method="post" onSubmit={submit} noValidate className="max-w-2xl space-y-4">
      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="What is it for?" className="sm:col-span-2" error={errors.invoiceId?.message}>
            <Select {...register("invoiceId", { onChange: (e) => { const next = invoices.find((i) => i.id === e.target.value); setValue("amount", next ? toDecimalString(next.balance, currency) : ""); } })}>
              <option value="">A direct sale, not on an invoice</option>
              {invoices.map((i) => <option key={i.id} value={i.id}>{i.number} · {i.customer_name} · {formatMoney(i.balance, currency)} due</option>)}
            </Select>
          </Field>
          {!invoice && <Field label="Customer" optional className="sm:col-span-2" error={errors.customerId?.message}><Select {...register("customerId")}><option value="">Walk-in or not recorded</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>}
          <Field label={`Amount (${currency})`} error={errors.amount?.message}
            hint={remaining === null ? undefined : remaining > 0 ? `${formatMoney(remaining, currency)} will still be due` : remaining === 0 ? "This settles the invoice" : `More than the ${formatMoney(invoice!.balance, currency)} due`}>
            <Input inputMode="decimal" placeholder="0.00" className="tabular" {...register("amount")} />
          </Field>
          <Field label="Date received" error={errors.paidOn?.message}><Input type="date" max={today} {...register("paidOn")} /></Field>
          <Field label="Method" error={errors.method?.message}><Select {...register("method")}>{PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</Select></Field>
          <Field label="Reference" optional hint="Transfer or receipt number" error={errors.reference?.message}><Input {...register("reference")} /></Field>
          <Field label="Notes" optional className="sm:col-span-2" error={errors.notes?.message}><Textarea rows={2} {...register("notes")} /></Field>
        </div>
      </Card>
      <FormError>{formError}</FormError>
      <div className="flex gap-2"><Button type="submit" loading={submitting}>Record payment</Button><Button variant="ghost" onClick={() => router.back()}>Cancel</Button></div>
    </form>
  );
}

export function VoidPaymentButton({ id, onInvoice }: { id: string; onInvoice: boolean }) {
  const [reason, setReason] = useState("");
  return (
    <ConfirmButton trigger="Void payment" title="Void this payment?" confirmLabel="Void payment" action={() => voidPayment(id, reason)} onSuccess={() => toast.success("Payment voided")}
      description={`Use this to correct a mistake. The record is kept but stops counting towards revenue${onInvoice ? ", and the invoice goes back to being owed" : ""}. This cannot be undone.`}>
      <Field label="Reason" optional><Input value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} /></Field>
    </ConfirmButton>
  );
}
