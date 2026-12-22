import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { roleCan, type Permission, type Role } from "@/lib/permissions";
import { todayIn } from "@/lib/dates";
import type { Workspace, WorkspaceSettings } from "@/types/domain";

export const WORKSPACE_COOKIE = "cf_workspace";

export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  return { id: data.claims.sub, email: String(data.claims.email ?? "") };
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/sign-in");
  return user;
}

export type Membership = { role: Role; workspace: Workspace; settings: WorkspaceSettings };

export const getMemberships = cache(async (): Promise<Membership[]> => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .select("role, workspace:workspaces!inner(*, settings:workspace_settings!inner(*))")
    .eq("user_id", user.id)
    .order("created_at");
  if (error) throw new Error("Could not load your workspaces.", { cause: error });
  return data.map(({ role, workspace: { settings, ...workspace } }) => ({ role, workspace, settings: settings as WorkspaceSettings }));
});

/** The active workspace. The cookie is only a preference: it is matched against real memberships on every request. */
export const getContext = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const memberships = await getMemberships();
  const preferred = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  const active = memberships.find((m) => m.workspace.id === preferred) ?? memberships[0];
  if (!active) return null;
  return {
    user, ...active, memberships,
    supabase: await createClient(),
    today: todayIn(active.workspace.timezone),
    can: (permission: Permission) => roleCan(active.role, permission),
  };
});
export type AppContext = NonNullable<Awaited<ReturnType<typeof getContext>>>;

/** For pages. Without the permission the page does not exist for this user. */
export async function requireContext(permission?: Permission): Promise<AppContext> {
  await requireUser();
  const context = await getContext();
  if (!context) redirect("/onboarding");
  if (permission && !context.can(permission)) notFound();
  return context;
}
