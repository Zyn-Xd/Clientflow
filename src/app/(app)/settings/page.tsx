import type { Metadata } from "next";
import { BusinessForm } from "@/components/app/settings-forms";
import { Card, Details } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { COUNTRIES } from "@/lib/options";
import { publicUrl } from "@/lib/storage-url";

export const metadata: Metadata = { title: "Business settings" };

export default async function BusinessSettingsPage() {
  const { workspace: w, can, supabase } = await requireContext();
  if (!can("settings.manage")) {
    return <Card title="Business profile" description="Ask an owner or admin to change these"><Details items={[["Name", w.name], ["Category", w.business_type], ["Email", w.email], ["Phone", w.phone], ["Address", w.address], ["Country", COUNTRIES.find((c) => c.code === w.country)?.name], ["Currency", w.currency], ["Timezone", w.timezone]]} /></Card>;
  }
  const counts = await Promise.all((["invoices", "payments", "expenses"] as const).map((t) => supabase.from(t).select("id", { count: "exact", head: true }).eq("workspace_id", w.id)));
  return <BusinessForm logo={publicUrl("branding", w.logo_path)} currencyLocked={counts.some((c) => !!c.count)} values={{ name: w.name, businessType: w.business_type, email: w.email ?? "", phone: w.phone ?? "", address: w.address ?? "", country: w.country, currency: w.currency, timezone: w.timezone }} />;
}
