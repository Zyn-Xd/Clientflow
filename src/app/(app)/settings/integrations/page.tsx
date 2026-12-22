import type { Metadata } from "next";
import { SubaccountForm } from "@/components/app/settings-forms";
import { Badge, Card } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { appUrl, emailConfig, flutterwaveConfig } from "@/lib/env";

export const metadata: Metadata = { title: "Integrations" };

export default async function IntegrationsPage() {
  const { settings, role } = await requireContext("settings.manage");
  const payments = flutterwaveConfig(), email = emailConfig();
  const needsAccount = payments?.mode === "live" && !settings.flutterwave_subaccount_id;
  return (
    <div className="space-y-4">
      <Card title="Flutterwave" description="Lets customers pay an invoice online from its share link" action={!payments ? <Badge>Not connected</Badge> : payments.mode === "test" ? <Badge tone="amber">Test mode</Badge> : needsAccount ? <Badge tone="amber">Needs settlement account</Badge> : <Badge tone="green">Live</Badge>}>
        <div className="space-y-4 text-sm text-gray-700">
          {!payments && <p>Online payment is off, so customers do not see a pay button. Whoever hosts ClientFlow turns it on by adding the Flutterwave keys described in the README. You can still record payments by hand.</p>}
          {payments?.mode === "test" && <p>Customers see a pay button marked as a test. Only Flutterwave test cards work and no real money moves.</p>}
          {needsAccount && <p>Live payments are ready, but this workspace has no settlement account. Add one below and the pay button will appear on your invoices.</p>}
          {payments && <p className="text-[13px] text-muted">Webhook address: <code className="rounded bg-gray-100 text-ink px-1.5 py-0.5 break-all">{appUrl()}/api/webhooks/flutterwave</code></p>}
          {role === "owner" ? <SubaccountForm value={settings.flutterwave_subaccount_id ?? ""} /> : <p className="text-[13px] text-muted">Settlement account: {settings.flutterwave_subaccount_id ?? "not set"}. Only the owner can change it.</p>}
        </div>
      </Card>
      <Card title="Email" description="Sends invoices, invitations and notifications through Resend" action={email ? <Badge tone="green">Connected</Badge> : <Badge>Not connected</Badge>}>
        <p className="text-sm text-gray-700">{email ? <>Messages are sent from <code className="rounded bg-gray-100 text-ink px-1.5 py-0.5">{email.from}</code>. Replies to invoices go to your business email.</> : "Email is off. Invoices can still be shared by link, WhatsApp or PDF, and invitations by copying their link."}</p>
      </Card>
    </div>
  );
}
