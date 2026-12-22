"use server";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { dbFailure, fail, ok, UserError, validated, workspaceAction, type ActionResult } from "@/lib/action";
import { getMemberships, requireUser, WORKSPACE_COOKIE } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { readUpload, storeUpload } from "@/lib/uploads";
import { onboardingSchema } from "@/lib/validations";
import { isUuid } from "@/lib/utils";
import { z } from "zod";

async function activate(workspaceId: string) {
  (await cookies()).set(WORKSPACE_COOKIE, workspaceId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 31_536_000, path: "/" });
}

export async function createWorkspace(files: FormData | null, input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    return await validated(onboardingSchema, input, async (v) => {
      const logo = await readUpload("branding", files); // reject a bad file before creating anything
      const supabase = await createClient();
      const { data: id, error } = await supabase.rpc("create_workspace", {
        p_name: v.name, p_business_type: v.businessType, p_email: v.email, p_phone: v.phone, p_country: v.country, p_currency: v.currency, p_timezone: v.timezone,
      });
      if (error) return dbFailure(error);
      await supabase.from("profiles").update({ full_name: v.fullName }).eq("id", user.id);
      if (logo) {
        // The workspace is usable without a logo, so a failed upload does not undo it.
        try {
          await supabase.from("workspaces").update({ logo_path: await storeUpload(supabase, id, logo) }).eq("id", id);
        } catch { /* can be added later in settings */ }
      }
      await activate(id);
      redirect("/dashboard?welcome=1");
    });
  } catch (error) {
    unstable_rethrow(error);
    return fail(error instanceof UserError ? error.message : "Something went wrong. Please try again.");
  }
}

export async function openDemoWorkspace(): Promise<ActionResult> {
  await requireUser();
  const { data, error } = await (await createClient()).rpc("create_demo_workspace");
  if (error) return dbFailure(error);
  await activate(data);
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function switchWorkspace(workspaceId: string) {
  const memberships = await getMemberships();
  if (memberships.some((m) => m.workspace.id === workspaceId)) await activate(workspaceId);
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function acceptInvitation(target: { token: string } | { id: string }): Promise<ActionResult> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invitation",
    "token" in target ? { p_token_hash: createHash("sha256").update(String(target.token)).digest("hex") } : { p_invitation: isUuid(target.id) ? target.id : undefined });
  if (error) return dbFailure(error);
  await activate(data);
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export const dismissChecklist = async () =>
  workspaceAction("settings.manage", z.undefined(), undefined, async (_, { supabase, workspace }) => {
    const { error } = await supabase.from("workspaces").update({ checklist_dismissed_at: new Date().toISOString() }).eq("id", workspace.id);
    if (error) return dbFailure(error);
    revalidatePath("/dashboard");
    return ok();
  });
