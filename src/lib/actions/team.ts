"use server";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dbFailure, fail, ok, workspaceAction, type ActionResult } from "@/lib/action";
import { WORKSPACE_COOKIE } from "@/lib/auth";
import { appUrl } from "@/lib/env";
import { sendEmail } from "@/lib/email/send";
import { renderEmail } from "@/lib/email/templates";
import { ROLE_INFO, type Role } from "@/lib/permissions";
import { rateLimit } from "@/lib/rate-limit";
import { inviteSchema } from "@/lib/validations";
import { verifyPassword } from "@/lib/verify-password";

export type InviteResult = { link: string; emailed: boolean; email: string };

// The link carries the token; the database keeps only its hash.
const newToken = () => { const token = randomBytes(32).toString("base64url"); return { token, hash: createHash("sha256").update(token).digest("hex") }; };

async function deliver(email: string, role: Role, workspace: string, token: string): Promise<InviteResult> {
  const link = `${appUrl()}/invite/${token}`;
  const outcome = await sendEmail({
    to: email, subject: `Join ${workspace} on ClientFlow`,
    ...renderEmail({ heading: `Join ${workspace}`, paragraphs: [`You have been invited to ${workspace} on ClientFlow as ${ROLE_INFO[role].label.toLowerCase()}.`, "The invitation lasts seven days and only works for this email address."], button: { label: "View invitation", url: link }, footer: "If you were not expecting this, you can ignore it." }),
  });
  return { link, emailed: outcome === "sent", email };
}

export const inviteMember = async (input: unknown) =>
  workspaceAction("team.manage", inviteSchema, input, async ({ email, role }, { supabase, workspace }): Promise<ActionResult<InviteResult>> => {
    await rateLimit("invite", workspace.id);
    const { token, hash } = newToken();
    const { error } = await supabase.rpc("create_invitation", { p_workspace: workspace.id, p_email: email, p_role: role, p_token_hash: hash });
    if (error) return dbFailure(error);
    revalidatePath("/team");
    return ok(await deliver(email, role, workspace.name, token));
  });

export const resendInvitation = async (id: string) =>
  workspaceAction("team.manage", z.uuid(), id, async (value, { supabase, workspace }): Promise<ActionResult<InviteResult>> => {
    await rateLimit("invite", workspace.id);
    const { data } = await supabase.from("invitations").select("email, role").eq("id", value).eq("workspace_id", workspace.id).maybeSingle();
    if (!data) return fail("Invitation not found.");
    const { token, hash } = newToken();
    const { error } = await supabase.rpc("renew_invitation", { p_invitation: value, p_token_hash: hash });
    if (error) return dbFailure(error);
    revalidatePath("/team");
    return ok(await deliver(data.email, data.role, workspace.name, token));
  });

export const revokeInvitation = async (id: string) =>
  workspaceAction("team.manage", z.uuid(), id, async (value, { supabase }) => {
    const { error } = await supabase.rpc("revoke_invitation", { p_invitation: value });
    if (error) return dbFailure(error);
    revalidatePath("/team");
    return ok();
  });

export const changeRole = async (userId: string, role: string) =>
  workspaceAction("team.manage", z.object({ userId: z.uuid(), role: z.enum(["admin", "manager", "staff"]) }), { userId, role }, async (v, { supabase, workspace }) => {
    const { error } = await supabase.rpc("set_member_role", { p_workspace: workspace.id, p_user: v.userId, p_role: v.role });
    if (error) return dbFailure(error);
    revalidatePath("/team");
    return ok();
  });

export const removeMember = async (userId: string) =>
  workspaceAction(null, z.uuid(), userId, async (value, { supabase, workspace, user }) => {
    const { error } = await supabase.rpc("remove_member", { p_workspace: workspace.id, p_user: value });
    if (error) return dbFailure(error);
    revalidatePath("/", "layout");
    if (value === user.id) {
      (await cookies()).delete(WORKSPACE_COOKIE);
      redirect("/dashboard");
    }
    return ok();
  });

export const transferOwnership = async (userId: string, password: string) =>
  workspaceAction("workspace.own", z.object({ userId: z.uuid("Choose a member"), password: z.string().min(1, "Enter your password") }), { userId, password }, async (v, { supabase, workspace, user }) => {
    if (!(await verifyPassword(user, v.password))) return fail("That password is not correct.");
    const { error } = await supabase.rpc("transfer_ownership", { p_workspace: workspace.id, p_new_owner: v.userId });
    if (error) return dbFailure(error);
    revalidatePath("/", "layout");
    return ok();
  });
