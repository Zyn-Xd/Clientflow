"use client";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/form";
import { useActionForm } from "@/hooks/use-action-form";
import { startCheckout } from "@/lib/actions/checkout";
import { emailSchema } from "@/lib/validations";

export function PayForm({ token, email, amount, test }: { token: string; email: string; amount: string; test: boolean }) {
  const { register, submit, errors, formError, submitting } = useActionForm({ schema: emailSchema, defaultValues: { email }, action: startCheckout.bind(null, token) });
  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4">
      {test && <p className="rounded-lg bg-amber-50 p-3 text-[13px] text-amber-900"><strong className="font-semibold">Test mode.</strong> Use a Flutterwave test card. No real money moves.</p>}
      <Field label="Email for your receipt" error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
      <FormError>{formError}</FormError>
      <Button type="submit" size="lg" className="w-full" loading={submitting}><CreditCard />Pay {amount}</Button>
      <p className="text-center text-xs text-muted">You will finish paying on Flutterwave.</p>
    </form>
  );
}
