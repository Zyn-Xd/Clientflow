"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFieldArray, useWatch } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/display";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { useActionForm } from "@/hooks/use-action-form";
import { saveInvoice } from "@/lib/actions/invoices";
import { calculateTotals, lineAmount } from "@/lib/invoice-totals";
import { formatMoney, parseMoney } from "@/lib/money";
import { invoiceSchema, type InvoiceInput } from "@/lib/validations";
import { cn } from "@/lib/utils";

export function InvoiceForm({ id, values, customers, currency }: { id?: string; values: InvoiceInput; currency: string; customers: { id: string; name: string; company: string | null }[] }) {
  const router = useRouter();
  const { register, control, submit, errors, formError, submitting } = useActionForm<InvoiceInput, { id: string }>({
    schema: invoiceSchema, defaultValues: values, action: saveInvoice.bind(null, id ?? null),
    onSuccess: (saved) => { toast.success(id ? "Invoice updated" : "Invoice saved as a draft"); router.push(`/invoices/${saved.id}`); },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const live = useWatch({ control }) as InvoiceInput;
  const price = (value: string | undefined) => parseMoney(value ?? "", currency) ?? 0;
  const totals = calculateTotals({
    items: live.items.map((i) => ({ quantity: i.quantity ?? "", unitPrice: price(i.unitPrice) })),
    discountType: live.discountType, discountValue: live.discountType === "fixed" ? price(live.discountValue) : live.discountValue, taxRate: live.taxRate,
  });
  const money = (n: number) => formatMoney(n, currency);
  return (
    <form method="post" onSubmit={submit} noValidate className="grid items-start gap-4 lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4">
        <Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Customer" error={errors.customerId?.message}>
                <Select {...register("customerId")}><option value="">Choose a customer</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ""}</option>)}</Select>
              </Field>
              <p className="mt-1.5 text-[13px] text-muted">Not listed? <Link href="/customers/new" className="font-medium text-brand-700 hover:underline">Add a customer</Link></p>
            </div>
            <Field label="Issue date" error={errors.issueDate?.message}><Input type="date" {...register("issueDate")} /></Field>
            <Field label="Due date" error={errors.dueDate?.message}><Input type="date" {...register("dueDate")} /></Field>
          </div>
        </Card>
        <Card title="Items" description={`Prices in ${currency}`}>
          <ul className="space-y-4 sm:space-y-3">
            {fields.map((field, i) => {
              const e = errors.items?.[i], first = i === 0;
              return (
                <li key={field.id} className="grid grid-cols-[1fr_1fr_auto] items-start gap-x-3 gap-y-2 border-b border-gray-100 pb-4 last:border-0 last:pb-0 sm:grid-cols-[1fr_5.5rem_8.5rem_8rem_auto] sm:border-0 sm:pb-0">
                  <Field label={`Description, item ${i + 1}`} hideLabel={!first} className="col-span-3 sm:col-span-1" error={e?.description?.message}><Input placeholder="What are you charging for?" {...register(`items.${i}.description`)} /></Field>
                  <Field label={first ? "Quantity" : `Quantity, item ${i + 1}`} hideLabel={!first} error={e?.quantity?.message}><Input inputMode="decimal" className="tabular" {...register(`items.${i}.quantity`)} /></Field>
                  <Field label={first ? "Unit price" : `Unit price, item ${i + 1}`} hideLabel={!first} error={e?.unitPrice?.message}><Input inputMode="decimal" placeholder="0.00" className="tabular" {...register(`items.${i}.unitPrice`)} /></Field>
                  <p className={cn("tabular order-last col-span-3 truncate text-right text-sm font-medium sm:order-none sm:col-span-1 sm:pt-2.5", first && "sm:pt-9")}><span className="font-normal text-muted sm:sr-only">Amount </span>{money(lineAmount(live.items[i]?.quantity ?? "", price(live.items[i]?.unitPrice)))}</p>
                  <Button variant="ghost" size="icon" aria-label={`Remove item ${i + 1}`} disabled={fields.length === 1} onClick={() => remove(i)} className={cn("px-0", first && "mt-7")}><Trash2 /></Button>
                </li>
              );
            })}
          </ul>
          <Button variant="secondary" size="sm" className="mt-4" disabled={fields.length >= 100} onClick={() => append({ description: "", quantity: "1", unitPrice: "" })}><Plus />Add item</Button>
        </Card>
        <Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Payment instructions" optional hint="Bank details, for example" error={errors.paymentInstructions?.message}><Textarea rows={4} {...register("paymentInstructions")} /></Field>
            <Field label="Notes to customer" optional error={errors.notes?.message}><Textarea rows={4} {...register("notes")} /></Field>
          </div>
        </Card>
      </div>
      <div className="space-y-4 lg:sticky lg:top-24">
        <Card title="Summary">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Discount"><Select {...register("discountType")}><option value="none">None</option><option value="percent">Percent</option><option value="fixed">Amount</option></Select></Field>
              {live.discountType !== "none" && <Field label={live.discountType === "percent" ? "Percent off" : `Amount off`} error={errors.discountValue?.message}><Input inputMode="decimal" className="tabular" {...register("discountValue")} /></Field>}
            </div>
            <Field label="Tax rate (%)" error={errors.taxRate?.message}><Input inputMode="decimal" className="tabular" {...register("taxRate")} /></Field>
            <dl className="tabular space-y-1.5 border-t border-line pt-4 text-sm" aria-live="polite">
              {([["Subtotal", money(totals.subtotal)], ["Discount", `−${money(totals.discount)}`], ["Tax", money(totals.tax)]] as const).map(([l, v]) => <div key={l} className="flex justify-between gap-3 text-gray-600"><dt>{l}</dt><dd className="break-all">{v}</dd></div>)}
              <div className="flex justify-between gap-3 border-t border-line pt-3 text-base font-semibold"><dt>Total</dt><dd className="break-all">{money(totals.total)}</dd></div>
            </dl>
            {totals.discountTooLarge && <p role="alert" className="text-[13px] text-red-700">The discount is larger than the subtotal.</p>}
          </div>
        </Card>
        <FormError>{formError}</FormError>
        <div className="flex gap-2"><Button type="submit" className="flex-1" loading={submitting}>{id ? "Save changes" : "Save draft"}</Button><Button variant="ghost" onClick={() => router.back()}>Cancel</Button></div>
      </div>
    </form>
  );
}
