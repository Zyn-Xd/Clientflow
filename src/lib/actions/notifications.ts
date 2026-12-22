"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbFailure, ok, workspaceAction } from "@/lib/action";
import { NOTIFICATION_TYPES } from "@/lib/options";

export const markRead = async (id: string | null, read = true) =>
  workspaceAction(null, z.object({ id: z.uuid().nullable(), read: z.boolean() }), { id, read }, async (v, { supabase, workspace }) => {
    let query = supabase.from("notifications").update({ read_at: v.read ? new Date().toISOString() : null }).eq("workspace_id", workspace.id);
    query = v.id ? query.eq("id", v.id) : query.is("read_at", null);
    const { error } = await query;
    if (error) return dbFailure(error);
    revalidatePath("/", "layout");
    return ok();
  });

const types = NOTIFICATION_TYPES.map((t) => t.value) as [string, ...string[]];
export const saveNotificationPreferences = async (input: unknown) =>
  workspaceAction(null, z.object({ muted: z.array(z.enum(types)).max(types.length), email: z.boolean() }), input, async (v, { supabase, workspace, user }) => {
    const { error } = await supabase.from("workspace_members").update({ muted_types: v.muted, email_notifications: v.email }).eq("workspace_id", workspace.id).eq("user_id", user.id);
    if (error) return dbFailure(error);
    revalidatePath("/settings/notifications");
    return ok();
  });
