"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input, Select } from "@/components/ui/form";
import { FileInput } from "@/components/ui/file-input";
import { useActionForm } from "@/hooks/use-action-form";
import { acceptInvitation, createWorkspace, openDemoWorkspace } from "@/lib/actions/workspace";
import { onboardingSchema } from "@/lib/validations";
import { CURRENCIES } from "@/lib/money";
import { BUSINESS_TYPES, COUNTRIES, TIMEZONES } from "@/lib/options";
import type { ActionResult } from "@/lib/action";

export function OnboardingForm({ fullName, email }: { fullName: string; email: string }) {
  const [logo, setLogo] = useState<File | null>(null);
  const { register, setValue, submit, errors, formError, submitting } = useActionForm({
    schema: onboardingSchema,
    defaultValues: { fullName, name: "", businessType: "", email, phone: "", country: "NG", currency: "NGN", timezone: "Africa/Lagos" },
    action: (values) => {
      const files = new FormData();
      if (logo) files.set("file", logo);
      return createWorkspace(files, values);
    },
  });
  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-8">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-semibold">You and your business</legend>
        <Field label="Your full name" className="sm:col-span-2" error={errors.fullName?.message}><Input autoComplete="name" {...register("fullName")} /></Field>
        <Field label="Business name" error={errors.name?.message}><Input autoComplete="organization" {...register("name")} /></Field>
        <Field label="Business category" error={errors.businessType?.message}>
          <Select {...register("businessType")}><option value="">Choose one</option>{BUSINESS_TYPES.map((t) => <option key={t}>{t}</option>)}</Select>
        </Field>
        <Field label="Business email" optional hint="Shown on your invoices" error={errors.email?.message}><Input type="email" {...register("email")} /></Field>
        <Field label="Phone number" optional error={errors.phone?.message}><Input type="tel" autoComplete="tel" {...register("phone")} /></Field>
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-semibold">Location and money</legend>
        <Field label="Country" className="sm:col-span-2" error={errors.country?.message}>
          <Select {...register("country", { onChange: (e) => {
            const country = COUNTRIES.find((c) => c.code === e.target.value);
            if (country) { setValue("currency", country.currency); setValue("timezone", country.timezone); }
          } })}>{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select>
        </Field>
        <Field label="Currency" hint="Fixed once you record money" error={errors.currency?.message}>
          <Select {...register("currency")}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</Select>
        </Field>
        <Field label="Timezone" hint="Used for due dates and reports" error={errors.timezone?.message}>
          <Select {...register("timezone")}>{TIMEZONES.map((t) => <option key={t} value={t}>{t.replaceAll("_", " ")}</option>)}</Select>
        </Field>
      </fieldset>
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Logo <span className="font-normal text-muted">(optional)</span></legend>
        <FileInput label="Choose logo" accept="image/png,image/jpeg" maxBytes={2 * 1024 * 1024} hint="PNG or JPG, up to 2 MB" onChange={setLogo} />
      </fieldset>
      <FormError>{formError}</FormError>
      <Button type="submit" size="lg" className="w-full sm:w-auto" loading={submitting}>Create workspace</Button>
    </form>
  );
}

export function ActionButton({ action, children, variant = "secondary", size }: { action: () => Promise<ActionResult>; children: React.ReactNode; variant?: "primary" | "secondary"; size?: "sm" | "md" }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <Button variant={variant} size={size} loading={pending} onClick={() => start(async () => { const r = await action(); if (r && !r.ok) setError(r.error); })}>{children}</Button>
      <FormError>{error}</FormError>
    </div>
  );
}
export const DemoButton = () => <ActionButton action={openDemoWorkspace}>Explore with sample data</ActionButton>;
export const AcceptButton = ({ target }: { target: { token: string } | { id: string } }) => <ActionButton variant="primary" action={() => acceptInvitation(target)}>Accept invitation</ActionButton>;
