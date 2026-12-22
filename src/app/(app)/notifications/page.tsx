import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { MarkAllRead, NotificationItem } from "@/components/app/notifications";
import { ButtonLink } from "@/components/ui/button";
import { PAGE_SIZE, pageNumber, Pagination } from "@/components/ui/data-table";
import { Card, EmptyState, PageHeader } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { formatDateTime } from "@/lib/dates";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const params = await searchParams, page = pageNumber(params.page);
  const { supabase, workspace } = await requireContext();
  const { data, count, error } = await supabase.from("notifications").select("*", { count: "exact" }).eq("workspace_id", workspace.id).order("created_at", { ascending: false }).order("id").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error && error.code !== "PGRST103") throw new Error("Could not load notifications.", { cause: error });
  return (
    <>
      <PageHeader title="Notifications" description={`Activity in ${workspace.name}`}><ButtonLink href="/settings/notifications" variant="secondary">Preferences</ButtonLink>{data?.some((n) => !n.read_at) && <MarkAllRead />}</PageHeader>
      <Card flush className="max-w-3xl overflow-hidden">
        {data?.length ? <><ul className="divide-y divide-gray-100">{data.map((n) => <NotificationItem key={n.id} id={n.id} title={n.title} body={n.body} link={n.link} read={!!n.read_at} time={formatDateTime(n.created_at, workspace.timezone)} />)}</ul><Pagination page={page} total={count ?? 0} path="/notifications" params={params} /></>
          : <EmptyState icon={Bell} title="You are up to date">Payments, due invoices and team changes will show up here.</EmptyState>}
      </Card>
    </>
  );
}
