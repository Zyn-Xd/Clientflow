"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input, Textarea } from "@/components/ui/form";
import { useActionForm } from "@/hooks/use-action-form";
import { sendContactMessage } from "@/lib/actions/contact";
import { contactSchema } from "@/lib/validations";

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const { register, submit, errors, formError, submitting } = useActionForm({ schema: contactSchema, defaultValues: { name: "", email: "", message: "", website: "" }, action: sendContactMessage, onSuccess: () => setSent(true) });
  if (sent) return <div role="status" className="rounded-xl bg-brand-50 p-6"><p className="font-medium text-brand-800">Message received</p><p className="mt-1 text-gray-700">We will reply to the email address you gave.</p></div>;
  return (
    <form method="post" onSubmit={submit} noValidate className="relative space-y-4">
      <Field label="Name" error={errors.name?.message}><Input autoComplete="name" {...register("name")} /></Field>
      <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
      <Field label="Message" error={errors.message?.message}><Textarea rows={6} {...register("message")} /></Field>
      <div aria-hidden className="absolute -left-[9999px]"><label>Website<input tabIndex={-1} autoComplete="off" {...register("website")} /></label></div>
      <FormError>{formError}</FormError>
      <Button type="submit" size="lg" loading={submitting}>Send message</Button>
    </form>
  );
}
