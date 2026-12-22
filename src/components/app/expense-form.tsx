"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmButton, Dialog } from "@/components/ui/dialog";
import { Card } from "@/components/ui/display";
import { FileInput } from "@/components/ui/file-input";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { useActionForm } from "@/hooks/use-action-form";
import { addCategory, saveExpense, setExpenseArchived } from "@/lib/actions/expenses";
import { PAYMENT_METHODS } from "@/lib/options";
import { expenseSchema } from "@/lib/validations";

type Values = { title: string; description: string; amount: string; categoryId: string; method: string; spentOn: string };

export function ExpenseForm({ id, values, categories: initial, currency, hasReceipt }: { id?: string; values: Values; categories: { id: string; name: string }[]; currency: string; hasReceipt?: boolean }) {
  const router = useRouter();
  const [categories, setCategories] = useState(initial);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [removeReceipt, setRemoveReceipt] = useState(false);
  const [adding, setAdding] = useState(false);
  const { register, setValue, submit, errors, formError, submitting } = useActionForm<Values, { id: string }>({
    schema: expenseSchema, defaultValues: values,
    action: (v) => { const files = new FormData(); if (receipt) files.set("file", receipt); return saveExpense(id ?? null, removeReceipt, files, v); },
    onSuccess: () => { toast.success(id ? "Expense updated" : "Expense added"); router.push("/expenses"); },
  });
  return (
    <>
      <form method="post" onSubmit={submit} noValidate className="max-w-2xl space-y-4">
        <Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" className="sm:col-span-2" error={errors.title?.message}><Input autoFocus={!id} placeholder="e.g. Generator fuel" {...register("title")} /></Field>
            <Field label={`Amount (${currency})`} error={errors.amount?.message}><Input inputMode="decimal" placeholder="0.00" className="tabular" {...register("amount")} /></Field>
            <Field label="Date" error={errors.spentOn?.message}><Input type="date" {...register("spentOn")} /></Field>
            <div>
              <Field label="Category" error={errors.categoryId?.message}><Select {...register("categoryId")}><option value="">Choose one</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
              <button type="button" onClick={() => setAdding(true)} className="mt-1.5 text-[13px] font-medium text-brand-700 hover:underline">New category</button>
            </div>
            <Field label="Paid by" error={errors.method?.message}><Select {...register("method")}>{PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</Select></Field>
            <Field label="Description" optional className="sm:col-span-2" error={errors.description?.message}><Textarea {...register("description")} /></Field>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-[13px] font-medium text-gray-700">Receipt <span className="font-normal text-muted">(optional)</span></p>
              {hasReceipt && !removeReceipt && !receipt && (
                <p className="mb-3 flex flex-wrap items-center gap-3 text-sm"><a className="inline-flex items-center gap-1.5 text-brand-700 hover:underline" href={`/expenses/${id}/receipt`} target="_blank" rel="noopener"><Paperclip className="size-4" aria-hidden />View current receipt</a><button type="button" className="text-muted hover:text-ink" onClick={() => setRemoveReceipt(true)}>Remove</button></p>
              )}
              {removeReceipt && <p className="mb-3 text-[13px] text-muted">The current receipt will be deleted when you save. <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => setRemoveReceipt(false)}>Keep it</button></p>}
              <FileInput label={hasReceipt ? "Choose a new receipt" : "Attach receipt"} accept="image/png,image/jpeg,image/webp,application/pdf" maxBytes={4 * 1024 * 1024} hint="PNG, JPG, WebP or PDF, up to 4 MB. Only your team can open it." onChange={setReceipt} />
            </div>
          </div>
        </Card>
        <FormError>{formError}</FormError>
        <div className="flex gap-2"><Button type="submit" loading={submitting}>{id ? "Save changes" : "Add expense"}</Button><Button variant="ghost" onClick={() => router.back()}>Cancel</Button></div>
      </form>
      <Dialog open={adding} onClose={() => setAdding(false)} title="New category">
        <CategoryForm onAdded={(c) => { setCategories([...categories, c]); setAdding(false); setTimeout(() => setValue("categoryId", c.id, { shouldValidate: true })); }} />
      </Dialog>
    </>
  );
}

function CategoryForm({ onAdded }: { onAdded: (category: { id: string; name: string }) => void }) {
  const [name, setName] = useState(""), [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await addCategory({ name }); if (r.ok) onAdded(r.data); else setError(r.fieldErrors?.name ?? r.error); }); }} className="space-y-4">
      <Field label="Name" error={error ?? undefined}><Input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
      <div className="flex justify-end"><Button type="submit" loading={pending}>Add category</Button></div>
    </form>
  );
}

export function ArchiveExpenseButton({ id, title, archived }: { id: string; title: string; archived: boolean }) {
  const router = useRouter();
  return <ConfirmButton trigger={archived ? "Restore" : "Archive"} danger={!archived} title={archived ? `Restore “${title}”?` : `Archive “${title}”?`} confirmLabel={archived ? "Restore expense" : "Archive expense"}
    description={archived ? "It will count in your totals and reports again." : "It will stop counting in your totals and reports. You can restore it at any time."}
    action={() => setExpenseArchived(id, !archived)} onSuccess={() => { toast.success(archived ? "Expense restored" : "Expense archived"); router.push("/expenses"); }} />;
}
