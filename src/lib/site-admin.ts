import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { siteAdminIds } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE } from "@/components/ui/data-table";

/**
 * The site owner's read-only view across every workspace. This module is the only place that reads other
 * businesses' data for a person, so each function checks the caller itself instead of trusting the page.
 */
export const isSiteAdmin = (userId: string) => siteAdminIds().includes(userId.toLowerCase());

const requireSiteAdmin = cache(async () => {
  // getUser asks Supabase directly, so a deleted or signed-out account is refused straight away.
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) redirect("/sign-in?next=/admin");
  if (!isSiteAdmin(user.id)) notFound(); // the page does not exist for anyone else
  const admin = createAdminClient();
  if (!admin) throw new Error("The admin page needs SUPABASE_SERVICE_ROLE_KEY.");
  return admin;
});

const rows = (page: number) => [(page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1] as const;
function check(error: { code?: string } | null, what: string) {
  if (error && error.code !== "PGRST103") throw new Error(`Could not load ${what}.`, { cause: error }); // PGRST103: past the last page
}

export async function getSiteTotals() {
  const admin = await requireSiteAdmin();
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const head = { count: "exact", head: true } as const;
  const [users, recent, workspaces, messages] = await Promise.all([
    admin.from("profiles").select("id", head),
    admin.from("profiles").select("id", head).gte("created_at", weekAgo),
    admin.from("workspaces").select("id", head).eq("is_demo", false),
    admin.from("contact_messages").select("id", head),
  ]);
  for (const { error } of [users, recent, workspaces, messages]) check(error, "the totals");
  return { users: users.count ?? 0, recent: recent.count ?? 0, workspaces: workspaces.count ?? 0, messages: messages.count ?? 0 };
}

export type SiteUser = { id: string; name: string; email: string; joined: string; confirmed: boolean; lastSignIn: string | null; workspaces: string[] };

export async function getSiteUsers(page: number, search: string) {
  const admin = await requireSiteAdmin();
  let query = admin.from("profiles").select("id, full_name, email, created_at, workspace_members(workspaces(name))", { count: "exact" });
  if (search) query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
  const { data, count, error } = await query.order("created_at", { ascending: false }).order("id").range(...rows(page));
  check(error, "users");
  // Confirmation and sign-in times live in Supabase Auth, which only looks people up one at a time.
  const items = await Promise.all((data ?? []).map(async (p): Promise<SiteUser> => {
    const { data: { user } } = await admin.auth.admin.getUserById(p.id);
    return {
      id: p.id, name: p.full_name, email: p.email, joined: p.created_at,
      confirmed: !!user?.email_confirmed_at, lastSignIn: user?.last_sign_in_at ?? null,
      workspaces: p.workspace_members.flatMap((m) => m.workspaces?.name ?? []),
    };
  }));
  return { items, total: count ?? 0 };
}

export async function getContactMessages(page: number) {
  const admin = await requireSiteAdmin();
  const { data, count, error } = await admin.from("contact_messages").select("id, name, email, message, created_at", { count: "exact" })
    .order("created_at", { ascending: false }).order("id").range(...rows(page));
  check(error, "messages");
  return { items: data ?? [], total: count ?? 0 };
}

export type SiteEvent = { id: string; action: string; workspace: string; actor: string; at: string };

/** What happened and where. The summary is left out on purpose: it names businesses' own customers and amounts. */
export async function getSiteActivity(page: number) {
  const admin = await requireSiteAdmin();
  const { data, count, error } = await admin.from("activity_logs")
    .select("id, action, created_at, workspaces(name), actor:profiles(full_name, email)", { count: "exact" })
    .order("created_at", { ascending: false }).order("id", { ascending: false }).range(...rows(page));
  check(error, "activity");
  const items = (data ?? []).map((e): SiteEvent => ({
    id: String(e.id), action: actionLabel(e.action), workspace: e.workspaces?.name ?? "", at: e.created_at,
    actor: e.actor ? e.actor.full_name || e.actor.email : "ClientFlow",
  }));
  return { items, total: count ?? 0 };
}

/** "team.role_changed" -> "Team role changed" */
const actionLabel = (action: string) => {
  const words = action.replace(/[._]/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};
