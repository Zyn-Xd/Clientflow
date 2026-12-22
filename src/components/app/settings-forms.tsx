"use client";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/display";
import { FileInput } from "@/components/ui/file-input";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { useActionForm } from "@/hooks/use-action-form";
import { changeEmail, changePassword, saveBusiness, saveInvoiceSettings, saveProfile, saveSubaccount } from "@/lib/actions/settings";
import { CURRENCIES } from "@/lib/money";
import { BUSINESS_TYPES, COUNTRIES, TIMEZONES } from "@/lib/options";
import { businessSettingsSchema, changePasswordSchema, emailSchema, invoiceSettingsSchema } from "@/lib/validations";

const withFile = (file: File | null) => { const data = new FormData(); if (file) data.set("file", file); return data; };

function ImageSetting({ current, removed, setRemoved, onChange, label }: { current: string | null; removed: boolean; setRemoved: (v: boolean) => void; onChange: (f: File | null) => void; label: string }) {
  return (
    <div className="space-y-3">
      {current && !removed && (
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- workspace upload, already small */}
          <img src={current} alt={`Current ${label}`} className="h-14 max-w-40 rounded-lg border border-line object-contain" />
          <Button variant="ghost" size="sm" onClick={() => setRemoved(true)}>Remove</Button>
        </div>
      )}
      {removed && <p className="text-[13px] text-muted">It will be removed when you save. <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => setRemoved(false)}>Keep it</button></p>}
      <FileInput label={`Choose ${label}`} accept="image/png,image/jpeg" maxBytes={2 * 1024 * 1024} hint="PNG or JPG, up to 2 MB" onChange={onChange} />
    </div>
  );
}

type Business = { name: string; businessType: string; email: string; phone: string; address: string; country: string; currency: string; timezone: string };
export function BusinessForm({ values, logo, currencyLocked }: { values: Business; logo: string | null; currencyLocked: boolean }) {
  const [file, setFile] = useState<File | null>(null), [removed, setRemoved] = useState(false), [saves, setSaves] = useState(0);
  const { register, submit, errors, formError, submitting } = useActionForm<Business>({ schema: businessSettingsSchema, defaultValues: values, action: (v) => saveBusiness(removed, withFile(file), v), onSuccess: () => { setRemoved(false); setFile(null); setSaves(saves + 1); toast.success("Business details saved"); } });
  const types = BUSINESS_TYPES.includes(values.businessType) ? BUSINESS_TYPES : [values.businessType, ...BUSINESS_TYPES];
  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4">
      <Card title="Business profile" description="Shown on your invoices">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Business name" error={errors.name?.message}><Input {...register("name")} /></Field>
          <Field label="Category" error={errors.businessType?.message}><Select {...register("businessType")}>{types.map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Email" optional error={errors.email?.message}><Input type="email" {...register("email")} /></Field>
          <Field label="Phone" optional error={errors.phone?.message}><Input type="tel" {...register("phone")} /></Field>
          <Field label="Address" optional className="sm:col-span-2" error={errors.address?.message}><Textarea rows={2} {...register("address")} /></Field>
          <div className="sm:col-span-2"><p className="mb-1.5 text-[13px] font-medium text-gray-700">Logo</p><ImageSetting key={saves} label="logo" current={logo} removed={removed} setRemoved={setRemoved} onChange={setFile} /></div>
        </div>
      </Card>
      <Card title="Location and money">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Country" className="sm:col-span-2" error={errors.country?.message}><Select {...register("country")}>{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select></Field>
          <Field label="Currency" hint={currencyLocked ? "Fixed, because money has already been recorded in it" : "Fixed once you record money"} error={errors.currency?.message}>
            {/* read-only rather than disabled, so the value is still submitted */}
            {currencyLocked ? <Input readOnly className="bg-gray-50 text-muted" {...register("currency")} /> : <Select {...register("currency")}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</Select>}
          </Field>
          <Field label="Timezone" hint="Decides when invoices become overdue" error={errors.timezone?.message}><Select {...register("timezone")}>{TIMEZONES.map((t) => <option key={t} value={t}>{t.replaceAll("_", " ")}</option>)}</Select></Field>
        </div>
      </Card>
      <FormError>{formError}</FormError>
      <Button type="submit" loading={submitting}>Save changes</Button>
    </form>
  );
}

type InvoiceSettings = { invoicePrefix: string; nextInvoiceNumber: string; defaultDueDays: string; defaultTaxRate: string; defaultPaymentInstructions: string; invoiceFooter: string };
export function InvoiceSettingsForm({ values }: { values: InvoiceSettings }) {
  const { register, watch, submit, errors, formError, submitting } = useActionForm<InvoiceSettings>({ schema: invoiceSettingsSchema, defaultValues: values, action: saveInvoiceSettings, onSuccess: () => toast.success("Invoice settings saved") });
  const [prefix, number] = watch(["invoicePrefix", "nextInvoiceNumber"]);
  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4">
      <Card title="Numbering">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Prefix" error={errors.invoicePrefix?.message}><Input {...register("invoicePrefix")} /></Field>
          <Field label="Next number" hint={`Next invoice: ${prefix}${number.padStart(4, "0")}. Numbers already used are skipped.`} error={errors.nextInvoiceNumber?.message}><Input inputMode="numeric" {...register("nextInvoiceNumber")} /></Field>
        </div>
      </Card>
      <Card title="Defaults for new invoices" description="You can change these on each invoice">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Days until due" error={errors.defaultDueDays?.message}><Input inputMode="numeric" {...register("defaultDueDays")} /></Field>
          <Field label="Tax rate (%)" hint="Nigerian VAT is 7.5%, if you charge it" error={errors.defaultTaxRate?.message}><Input inputMode="decimal" {...register("defaultTaxRate")} /></Field>
          <Field label="Payment instructions" optional hint="Your bank name, account name and number, for example" className="sm:col-span-2" error={errors.defaultPaymentInstructions?.message}><Textarea rows={4} {...register("defaultPaymentInstructions")} /></Field>
          <Field label="Footer" optional hint="Printed at the bottom, such as a registration number" className="sm:col-span-2" error={errors.invoiceFooter?.message}><Input {...register("invoiceFooter")} /></Field>
        </div>
      </Card>
      <FormError>{formError}</FormError>
      <Button type="submit" loading={submitting}>Save changes</Button>
    </form>
  );
}

const profileSchema = z.object({ fullName: z.string().trim().min(1, "Full name is required").max(120) });
export function ProfileForm({ fullName, avatar }: { fullName: string; avatar: string | null }) {
  const [file, setFile] = useState<File | null>(null), [removed, setRemoved] = useState(false), [saves, setSaves] = useState(0);
  const { register, submit, errors, formError, submitting } = useActionForm({ schema: profileSchema, defaultValues: { fullName }, action: (v) => saveProfile(removed, withFile(file), v), onSuccess: () => { setRemoved(false); setFile(null); setSaves(saves + 1); toast.success("Profile saved"); } });
  return (
    <Card title="Profile">
      <form method="post" onSubmit={submit} noValidate className="space-y-4">
        <Field label="Full name" error={errors.fullName?.message}><Input autoComplete="name" {...register("fullName")} /></Field>
        <div><p className="mb-1.5 text-[13px] font-medium text-gray-700">Profile picture</p><ImageSetting key={saves} label="picture" current={avatar} removed={removed} setRemoved={setRemoved} onChange={setFile} /></div>
        <FormError>{formError}</FormError><Button type="submit" loading={submitting}>Save profile</Button>
      </form>
    </Card>
  );
}

const emailChangeSchema = emailSchema.extend({ password: z.string().min(1, "Enter your password") });
export function EmailForm({ email }: { email: string }) {
  const [sent, setSent] = useState(false);
  const { register, submit, errors, formError, submitting } = useActionForm({ schema: emailChangeSchema, defaultValues: { email: "", password: "" }, action: changeEmail, onSuccess: () => setSent(true) });
  return (
    <Card title="Email address" description={`Currently ${email}`}>
      {sent ? <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-800">Check your email. The change takes effect once it is confirmed; you may need to confirm from both your old and new addresses.</p> : (
        <form method="post" onSubmit={submit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2"><Field label="New email" error={errors.email?.message}><Input type="email" autoComplete="off" {...register("email")} /></Field><Field label="Your password" error={errors.password?.message}><Input type="password" autoComplete="current-password" {...register("password")} /></Field></div>
          <FormError>{formError}</FormError><Button type="submit" variant="secondary" loading={submitting}>Change email</Button>
        </form>
      )}
    </Card>
  );
}

export function PasswordForm() {
  const { register, reset, submit, errors, formError, submitting } = useActionForm({ schema: changePasswordSchema, defaultValues: { current: "", password: "", confirm: "" }, action: changePassword, onSuccess: () => { reset(); toast.success("Password changed. Your other devices were signed out."); } });
  return (
    <Card title="Password">
      <form method="post" onSubmit={submit} noValidate className="space-y-4">
        <Field label="Current password" error={errors.current?.message}><Input type="password" autoComplete="current-password" {...register("current")} /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="New password" error={errors.password?.message}><Input type="password" autoComplete="new-password" {...register("password")} /></Field><Field label="Repeat new password" error={errors.confirm?.message}><Input type="password" autoComplete="new-password" {...register("confirm")} /></Field></div>
        <FormError>{formError}</FormError><Button type="submit" variant="secondary" loading={submitting}>Change password</Button>
      </form>
    </Card>
  );
}

const subaccountSchema = z.object({ subaccount: z.string().trim().regex(/^(RS_[A-Za-z0-9]{8,80})?$/, "It should look like RS_ followed by letters and numbers") });
export function SubaccountForm({ value }: { value: string }) {
  const { register, submit, errors, formError, submitting } = useActionForm({ schema: subaccountSchema, defaultValues: { subaccount: value }, action: saveSubaccount, onSuccess: () => toast.success("Settlement account saved") });
  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-3">
      <Field label="Flutterwave subaccount ID" hint="Where customers’ online payments for this workspace are settled. Only the owner can change this." error={errors.subaccount?.message}><Input placeholder="RS_…" autoComplete="off" {...register("subaccount")} /></Field>
      <FormError>{formError}</FormError><Button type="submit" variant="secondary" loading={submitting}>Save</Button>
    </form>
  );
}
