"use client";
import { useState } from "react";
import Link from "next/link";
import { useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/form";
import { PasswordMeter } from "@/components/password-meter";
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
  const { register, control, submit, errors, formError, submitting } = useActionForm({ schema: signUpSchema, defaultValues: { fullName: "", email: email ?? "", password: "", acceptTerms: false }, action: signUp });
  const [password, fullName, emailValue] = useWatch({ control, name: ["password", "fullName", "email"] });
  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4">
      <FormError>{formError}</FormError>
      <Field label="Full name" error={errors.fullName?.message}><Input autoComplete="name" autoFocus {...register("fullName")} /></Field>
      <Field label="Work email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
      <div>
        <Field label="Password" error={errors.password?.message}><Input type="password" autoComplete="new-password" {...register("password")} /></Field>
        <PasswordMeter password={password} personal={[fullName, emailValue.split("@")[0]]} />
      </div>
      <div>
        <div className="flex items-start gap-2.5">
          <input id="accept-terms" type="checkbox" required className="mt-0.5 size-4 shrink-0 accent-brand-700" aria-invalid={errors.acceptTerms ? true : undefined} aria-describedby={errors.acceptTerms ? "accept-terms-error" : undefined} {...register("acceptTerms")} />
          {/* New tabs, so reading them does not clear the form. */}
          <label htmlFor="accept-terms" className="text-[13px] text-gray-700">I agree to the <Link href="/terms" target="_blank" className={link}>Terms</Link> and <Link href="/privacy" target="_blank" className={link}>Privacy Policy</Link></label>
        </div>
        {errors.acceptTerms && <p id="accept-terms-error" className="mt-1.5 text-[13px] text-red-700">{errors.acceptTerms.message}</p>}
      </div>
      <Button type="submit" className="w-full" loading={submitting}>Create account</Button>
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
