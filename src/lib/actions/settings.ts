"use server";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { dbFailure, fail, ok, UserError, validated, workspaceAction, type ActionResult } from "@/lib/action";
import { requireUser } from "@/lib/auth";
import { appUrl } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { readUpload, removeUpload, storeUpload } from "@/lib/uploads";
import { businessSettingsSchema, changePasswordSchema, emailSchema, invoiceSettingsSchema } from "@/lib/validations";
import { verifyPassword } from "@/lib/verify-password";

const refresh = () => revalidatePath("/", "layout");

export const saveBusiness = async (removeLogo: boolean, files: FormData | null, input: unknown) =>
  workspaceAction("settings.manage", businessSettingsSchema, input, async (v, { supabase, workspace }) => {
    const upload = await readUpload("branding", files);
    const logo = upload ? await storeUpload(supabase, workspace.id, upload) : removeLogo ? null : workspace.logo_path;
    const { data, error } = await supabase.from("workspaces").update({
      name: v.name, business_type: v.businessType, email: v.email || null, phone: v.phone || null, address: v.address || null, country: v.country, currency: v.currency, timezone: v.timezone, logo_path: logo,
    }).eq("id", workspace.id).select("id").maybeSingle();
    if (error || !data) {
      if (upload) await removeUpload(supabase, "branding", logo);
      return error ? dbFailure(error) : fail("You do not have permission to do that.");
    }
    if (workspace.logo_path && workspace.logo_path !== logo) await removeUpload(supabase, "branding", workspace.logo_path);
    refresh();
    return ok();
  });

export const saveInvoiceSettings = async (input: unknown) =>
  workspaceAction("settings.manage", invoiceSettingsSchema, input, async (v, { supabase, workspace }) => {
    const { error } = await supabase.from("workspace_settings").update({
      invoice_prefix: v.invoicePrefix, next_invoice_number: Number(v.nextInvoiceNumber), default_due_days: Number(v.defaultDueDays), default_tax_rate: Number(v.defaultTaxRate),
      default_payment_instructions: v.defaultPaymentInstructions || null, invoice_footer: v.invoiceFooter || null,
    }).eq("workspace_id", workspace.id);
    if (error) return dbFailure(error);
    refresh();
    return ok();
  });

export const saveSubaccount = async (input: unknown) =>
  workspaceAction("workspace.own", z.object({ subaccount: z.string().trim().regex(/^(RS_[A-Za-z0-9]{8,80})?$/, "It should look like RS_ followed by letters and numbers") }), input, async ({ subaccount }, { supabase, workspace }) => {
    const { error } = await supabase.from("workspace_settings").update({ flutterwave_subaccount_id: subaccount || null }).eq("workspace_id", workspace.id);
    if (error) return dbFailure(error);
    refresh();
    return ok();
  });

async function accountAction<T>(run: (user: { id: string; email: string }) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await run(await requireUser());
  } catch (error) {
    unstable_rethrow(error);
    return fail(error instanceof UserError ? error.message : "Something went wrong. Please try again.");
  }
}

export const saveProfile = async (removePhoto: boolean, files: FormData | null, input: unknown) =>
  accountAction((user) => validated(z.object({ fullName: z.string().trim().min(1, "Full name is required").max(120) }), input, async ({ fullName }) => {
    const supabase = await createClient();
    const { data: profile } = await supabase.from("profiles").select("avatar_path").eq("id", user.id).single();
    const upload = await readUpload("avatars", files);
    const avatar = upload ? await storeUpload(supabase, user.id, upload) : removePhoto ? null : (profile?.avatar_path ?? null);
    const { error } = await supabase.from("profiles").update({ full_name: fullName, avatar_path: avatar }).eq("id", user.id);
    if (error) return dbFailure(error);
    if (profile?.avatar_path && profile.avatar_path !== avatar) await removeUpload(supabase, "avatars", profile.avatar_path);
    refresh();
    return ok();
  }));

export const changeEmail = async (input: unknown) =>
  accountAction((user) => validated(emailSchema.extend({ password: z.string().min(1, "Enter your password") }), input, async ({ email, password }) => {
    if (email === user.email) return fail("That is already your email address.");
    if (!(await verifyPassword(user, password))) return fail("That password is not correct.", { password: "Not correct" });
    const { error } = await (await createClient()).auth.updateUser({ email }, { emailRedirectTo: `${appUrl()}/auth/confirm?next=/settings/account` });
    if (error) return fail(error.code === "email_exists" ? "That email address cannot be used." : "We could not start the change. Please try again.");
    return ok();
  }));

export const changePassword = async (input: unknown) =>
  accountAction((user) => validated(changePasswordSchema, input, async ({ current, password }) => {
    await rateLimit("password", user.id);
    if (!(await verifyPassword(user, current))) return fail("Your current password is not correct.", { current: "Not correct" });
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return fail(error.code === "same_password" ? "Choose a password you have not used before." : error.code === "weak_password" ? "That password is too easy to guess." : "We could not change your password. Please try again.");
    await supabase.auth.signOut({ scope: "others" });
    return ok();
  }));
