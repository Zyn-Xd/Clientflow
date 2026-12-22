"use server";
import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, UserError, validated, type ActionResult } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { appUrl } from "@/lib/env";
import { safePath } from "@/lib/utils";
import { emailSchema, newPasswordSchema, signInSchema, signUpSchema } from "@/lib/validations";
import { WORKSPACE_COOKIE } from "@/lib/auth";
import { RECOVERY_COOKIE } from "@/lib/constants";

async function guarded<T>(run: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await run();
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof UserError) return fail(error.message);
    console.error("[auth]", error instanceof Error ? error.name : "unknown");
    return fail("Something went wrong. Please try again.");
  }
}

export const signIn = async (next: string | null, input: unknown) =>
  guarded(() => validated(signInSchema, input, async ({ email, password }) => {
    await rateLimit("sign-in");
    await rateLimit("sign-in", email);
    const { error } = await (await createClient()).auth.signInWithPassword({ email, password });
    if (error?.code === "email_not_confirmed") return fail("Confirm your email address first. Check your inbox for the link.");
    // one message for "no such account" and "wrong password"
    if (error) return fail(error.status === 429 ? "Too many attempts. Please wait a few minutes." : "That email and password do not match.");
    redirect(safePath(next));
  }));

export const signUp = async (input: unknown) =>
  guarded(() => validated(signUpSchema, input, async ({ fullName, email, password }) => {
    await rateLimit("sign-up");
    const { data, error } = await (await createClient()).auth.signUp({
      email, password, options: { data: { full_name: fullName }, emailRedirectTo: `${appUrl()}/auth/confirm?next=/onboarding` },
    });
    if (error?.code === "weak_password") return fail("Choose a stronger password.", { password: "This password is too easy to guess" });
    // An existing address gets the same answer as a new one, so accounts cannot be discovered here.
    if (error && error.code !== "user_already_exists") return fail(error.status === 429 ? "Too many attempts. Please wait a few minutes." : "We could not create your account. Please try again.");
    if (data.session) redirect("/onboarding");
    redirect(`/check-email?email=${encodeURIComponent(email)}`);
  }));

export const resendConfirmation = async (input: unknown) =>
  guarded(() => validated(emailSchema, input, async ({ email }) => {
    await rateLimit("sign-up");
    await (await createClient()).auth.resend({ type: "signup", email, options: { emailRedirectTo: `${appUrl()}/auth/confirm?next=/onboarding` } });
    return ok();
  }));

export const requestPasswordReset = async (input: unknown) =>
  guarded(() => validated(emailSchema, input, async ({ email }) => {
    await rateLimit("password-reset");
    await (await createClient()).auth.resetPasswordForEmail(email, { redirectTo: `${appUrl()}/auth/confirm?next=/reset-password` });
    return ok(); // same answer whether or not the account exists
  }));

export const setNewPassword = async (input: unknown) =>
  guarded(() => validated(newPasswordSchema, input, async ({ password }) => {
    const store = await cookies();
    if (!store.has(RECOVERY_COOKIE)) return fail("This reset link has expired. Request a new one.");
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error?.code === "same_password") return fail("Choose a password you have not used before.");
    if (error) return fail("This reset link has expired. Request a new one.");
    store.delete(RECOVERY_COOKIE);
    await supabase.auth.signOut({ scope: "others" });
    redirect("/dashboard");
  }));

export async function signOut() {
  await (await createClient()).auth.signOut({ scope: "local" });
  (await cookies()).delete(WORKSPACE_COOKIE);
  redirect("/sign-in");
}
