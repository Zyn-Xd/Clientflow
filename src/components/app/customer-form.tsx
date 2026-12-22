"use client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/dialog";
import { Card } from "@/components/ui/display";
import { Field, FormError, Input, Textarea } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { useActionForm } from "@/hooks/use-action-form";
import { saveCustomer, setCustomerArchived } from "@/lib/actions/customers";
import { customerSchema } from "@/lib/validations";

type Values = { name: string; email: string; phone: string; company: string; address: string; notes: string; tags: string };
const EMPTY: Values = { name: "", email: "", phone: "", company: "", address: "", notes: "", tags: "" };

export function CustomerForm({ id, values }: { id?: string; values?: Values }) {
  const router = useRouter();
  const { register, submit, errors, formError, submitting } = useActionForm<Values, { id: string }>({
    schema: customerSchema, defaultValues: values ?? EMPTY, action: saveCustomer.bind(null, id ?? null),
    onSuccess: (saved) => { toast.success(id ? "Customer updated" : "Customer added"); router.push(`/customers/${saved.id}`); },
  });
  return (
    <form method="post" onSubmit={submit} noValidate className="max-w-2xl space-y-4">
      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" error={errors.name?.message}><Input autoFocus={!id} autoComplete="off" {...register("name")} /></Field>
          <Field label="Company" optional error={errors.company?.message}><Input autoComplete="off" {...register("company")} /></Field>
          <Field label="Email" optional hint="Needed to email invoices" error={errors.email?.message}><Input type="email" autoComplete="off" {...register("email")} /></Field>
          <Field label="Phone" optional error={errors.phone?.message}><Input type="tel" autoComplete="off" {...register("phone")} /></Field>
          <Field label="Address" optional className="sm:col-span-2" error={errors.address?.message}><Textarea rows={2} {...register("address")} /></Field>
          <Field label="Tags" optional hint="Separate with commas, e.g. retainer, vip" className="sm:col-span-2" error={errors.tags?.message}><Input {...register("tags")} /></Field>
          <Field label="Internal notes" optional hint="Only your team sees these" className="sm:col-span-2" error={errors.notes?.message}><Textarea {...register("notes")} /></Field>
        </div>
      </Card>
      <FormError>{formError}</FormError>
      <div className="flex gap-2"><Button type="submit" loading={submitting}>{id ? "Save changes" : "Add customer"}</Button><Button variant="ghost" onClick={() => router.back()}>Cancel</Button></div>
    </form>
  );
}

export function ArchiveCustomerButton({ id, name, archived }: { id: string; name: string; archived: boolean }) {
  return (
    <ConfirmButton trigger={archived ? "Restore" : "Archive"} danger={!archived} confirmLabel={archived ? "Restore customer" : "Archive customer"}
      title={archived ? `Restore ${name}?` : `Archive ${name}?`}
      description={archived ? "They will appear in your customer list again and can be invoiced." : "They will be hidden from your list and cannot be invoiced. Their invoices and payments stay in your records, and you can restore them at any time."}
      action={() => setCustomerArchived(id, !archived)} onSuccess={() => toast.success(archived ? "Customer restored" : "Customer archived")} />
  );
}
