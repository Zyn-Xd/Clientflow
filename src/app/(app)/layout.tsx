import { cookies } from "next/headers";
import Link from "next/link";
import { Bell } from "lucide-react";
import { MobileNav, Sidebar } from "@/components/app/nav";
import { CreateMenu, UserMenu, WorkspaceSwitcher } from "@/components/app/menus";
import { Mark } from "@/components/brand";
import { buttonClass } from "@/components/ui/button";
import { requireContext } from "@/lib/auth";
import { isSiteAdmin } from "@/lib/site-admin";
import { publicUrl } from "@/lib/storage-url";

export const metadata = { robots: { index: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, workspace, role, memberships, supabase } = await requireContext();
  // Records reminders for invoices that are due; repeat calls are no-ops, so no scheduler is strictly required.
  await supabase.rpc("refresh_due_notifications", { p_workspace: workspace.id });
  const [{ data: profile }, { count }] = await Promise.all([
    supabase.from("profiles").select("full_name, avatar_path").eq("id", user.id).single(),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("workspace_id", workspace.id).is("read_at", null),
  ]);
  const unread = count ?? 0;
  const switcher = <WorkspaceSwitcher current={workspace.id} options={memberships.map((m) => ({ id: m.workspace.id, name: m.workspace.name, role: m.role, logo: publicUrl("branding", m.workspace.logo_path) }))} />;
  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <Sidebar role={role} unread={unread} defaultCollapsed={(await cookies()).get("cf_sidebar")?.value === "1"} switcher={switcher} />
      <div className="flex min-w-0 flex-1 flex-col">
        {workspace.is_demo && (
          <p className="bg-amber-50 px-4 py-2 text-center text-[13px] text-amber-900">
            <strong className="font-semibold">Demo workspace.</strong> Every customer, invoice and amount here is invented.{" "}
            <Link href="/onboarding?new=1" className="font-medium underline underline-offset-2 print:hidden">Set up your own</Link>
          </p>
        )}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-white px-4 sm:px-6 lg:h-16 print:hidden">
          <Link href="/dashboard" className="lg:hidden" aria-label="ClientFlow overview"><Mark className="size-7" /></Link>
          <p className="min-w-0 truncate font-medium lg:hidden">{workspace.name}</p>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <CreateMenu role={role} />
            <Link href="/notifications" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className={buttonClass({ variant: "ghost" }, "relative size-9 px-0 [&_svg]:size-4.5")}>
              <Bell aria-hidden />{unread > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brand-600 ring-2 ring-white" />}
            </Link>
            <UserMenu name={profile?.full_name ?? ""} email={user.email} avatar={publicUrl("avatars", profile?.avatar_path)} siteAdmin={isSiteAdmin(user.id)} />
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:pt-8 lg:pb-12 print:max-w-none print:p-0">{children}</main>
      </div>
      <MobileNav role={role} unread={unread} switcher={switcher} />
    </div>
  );
}
