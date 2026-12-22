import { SettingsNav } from "@/components/app/settings-nav";
import { PageHeader } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const { can, workspace } = await requireContext();
  const manage = can("settings.manage");
  return (
    <>
      <PageHeader title="Settings" description={workspace.name} />
      <div className="grid gap-6 lg:grid-cols-[11rem_1fr]">
        <SettingsNav items={[
          { href: "/settings", label: "Business" },
          ...(manage ? [{ href: "/settings/invoices", label: "Invoices" }] : []),
          { href: "/settings/account", label: "Your account" }, { href: "/settings/notifications", label: "Notifications" },
          ...(can("team.view") ? [{ href: "/team", label: "Team" }] : []),
          ...(manage ? [{ href: "/settings/integrations", label: "Integrations" }, { href: "/settings/billing", label: "Billing" }] : []),
        ]} />
        <div className="max-w-2xl min-w-0">{children}</div>
      </div>
    </>
  );
}
