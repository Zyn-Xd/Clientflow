import type { Metadata } from "next";
import { Badge, Card } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = { title: "Billing" };

export default async function BillingPage() {
  await requireContext("settings.manage");
  return (
    <div className="space-y-4">
      <Card title="Current plan" action={<Badge tone="green">Early access</Badge>}><p className="text-sm text-gray-700">ClientFlow is free while it is in early access. No card is on file and nothing will be charged. Paid plans will only start after you choose one.</p></Card>
      <Card title="Planned" description="Proposed prices, which may change. These cannot be bought yet.">
        <ul className="divide-y divide-gray-100">{PLANS.filter((p) => !p.available).map((p) => <li key={p.name} className="flex justify-between gap-4 py-3 first:pt-0 last:pb-0"><span><span className="font-medium">{p.name}</span><span className="block text-[13px] text-muted">{p.audience}</span></span><span className="text-right">{p.price}<span className="block text-[13px] text-muted">{p.period}</span></span></li>)}</ul>
      </Card>
    </div>
  );
}
