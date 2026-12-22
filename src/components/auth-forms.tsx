"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/form";
import { useActionForm } from "@/hooks/use-action-form";
import { requestPasswordReset, resendConfirmation, setNewPassword, signIn, signUp } from "@/lib/actions/auth";
import { emailSchema, newPasswordSchema, signInSchema, signUpSchema } from "@/lib/validations";

const link = "font-medium text-brand-700 hover:underline";

export function SignInForm({ next, notice }: { next: string | null; notice?: string }) {
  const { register, submit, errors, formError, submitting } = useActionForm({ schema: signInSchema, defaultValues: { email: "", password: "" }, action: signIn.bind(null, next) });
  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4">
      <FormError>{formError ?? notice}</FormError>
      <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" autoFocus {...register("email")} /></Field>
      <div>
        <Field label="Password" error={errors.password?.message}><Input type="password" autoComplete="current-password" {...register("password")} /></Field>
        <p className="mt-2 text-right text-[13px]"><Link href="/forgot-password" className={link}>Forgot your password?</Link></p>
      </div>
      <Button type="submit" className="w-full" loading={submitting}>Sign in</Button>
    </form>
  );
}

export function SignUpForm({ email }: { email?: string }) {
  const { register, submit, errors, formError, submitting } = useActionForm({ schema: signUpSchema, defaultValues: { fullName: "", email: email ?? "", password: "" }, action: signUp });
  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4">
      <FormError>{formError}</FormError>
      <Field label="Full name" error={errors.fullName?.message}><Input autoComplete="name" autoFocus {...register("fullName")} /></Field>
      <Field label="Work email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
      <Field label="Password" hint="At least 8 characters" error={errors.password?.message}><Input type="password" autoComplete="new-password" {...register("password")} /></Field>
      <Button type="submit" className="w-full" loading={submitting}>Create account</Button>
      <p className="text-[13px] text-muted">By creating an account you agree to the <Link href="/terms" className={link}>Terms</Link> and <Link href="/privacy" className={link}>Privacy Policy</Link>.</p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const { register, submit, errors, formError, submitting } = useActionForm({ schema: emailSchema, defaultValues: { email: "" }, action: requestPasswordReset, onSuccess: () => setSent(true) });
  if (sent) return <p role="status" className="rounded-lg bg-brand-50 p-4 text-sm text-brand-800">If an account exists for that address, a reset link is on its way. It can take a minute to arrive.</p>;
  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4">
      <FormError>{formError}</FormError>
      <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" autoFocus {...register("email")} /></Field>
      <Button type="submit" className="w-full" loading={submitting}>Send reset link</Button>
    </form>
  );
}

export function NewPasswordForm() {
  const { register, submit, errors, formError, submitting } = useActionForm({ schema: newPasswordSchema, defaultValues: { password: "", confirm: "" }, action: setNewPassword });
  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4">
      <FormError>{formError}</FormError>
      <Field label="New password" hint="At least 8 characters" error={errors.password?.message}><Input type="password" autoComplete="new-password" autoFocus {...register("password")} /></Field>
      <Field label="Repeat new password" error={errors.confirm?.message}><Input type="password" autoComplete="new-password" {...register("confirm")} /></Field>
      <Button type="submit" className="w-full" loading={submitting}>Save new password</Button>
    </form>
  );
}

export function ResendButton({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "busy" | "sent" | string>("idle");
  return (
    <div className="space-y-2">
      <Button variant="secondary" className="w-full" loading={state === "busy"} disabled={state === "sent"}
        onClick={async () => { setState("busy"); const r = await resendConfirmation({ email }); setState(r.ok ? "sent" : r.error); }}>
        {state === "sent" ? "Email sent again" : "Resend the email"}
      </Button>
      {!["idle", "busy", "sent"].includes(state) && <FormError>{state}</FormError>}
    </div>
  );
}
