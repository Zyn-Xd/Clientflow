import type { Metadata } from "next";
import Link from "next/link";
import { Activity, Mail, SearchX } from "lucide-react";
import { Logo } from "@/components/brand";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, pageNumber, Pagination, type Column } from "@/components/ui/data-table";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/display";
import { SearchInput } from "@/components/ui/filters";
import { formatDateTime } from "@/lib/dates";
import { getContactMessages, getSiteActivity, getSiteTotals, getSiteUsers, type SiteEvent, type SiteUser } from "@/lib/site-admin";
import { cn, searchTerm } from "@/lib/utils";

export const metadata: Metadata = { title: "Site admin", robots: { index: false } };

const VIEWS = [{ id: "users", label: "Users" }, { id: "messages", label: "Messages" }, { id: "activity", label: "Activity" }] as const;
const when = (timestamp: string) => formatDateTime(timestamp, "Africa/Lagos");

const userColumns: Column<SiteUser>[] = [
  { header: "Name", mobile: "title", cell: (u) => <span className="font-medium">{u.name || "No name"}</span> },
  { header: "Email", mobile: "subtitle", cell: (u) => u.email, className: "text-gray-600" },
  { header: "Workspaces", cell: (u) => u.workspaces.join(", ") || <span className="text-muted">None yet</span>, className: "max-w-56 truncate" },
  { header: "Joined", mobile: "subtitle", cell: (u) => when(u.joined), className: "text-gray-600" },
  { header: "Last sign-in", cell: (u) => u.lastSignIn ? when(u.lastSignIn) : "Never", className: "text-gray-600" },
  { header: "Email status", mobile: "badge", cell: (u) => u.confirmed ? <Badge tone="green">Confirmed</Badge> : <Badge tone="amber">Not confirmed</Badge> },
];
const eventColumns: Column<SiteEvent>[] = [
  { header: "What happened", mobile: "title", cell: (e) => <span className="font-medium">{e.action}</span> },
  { header: "Workspace", mobile: "subtitle", cell: (e) => e.workspace },
  { header: "By", mobile: "subtitle", cell: (e) => e.actor, className: "text-gray-600" },
  { header: "When", mobile: "subtitle", cell: (e) => when(e.at), className: "text-gray-600" },
];

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ view?: string; q?: string; page?: string }> }) {
  const params = await searchParams;
  const view = VIEWS.find((v) => v.id === params.view)?.id ?? "users";
  const page = pageNumber(params.page);
  // Checks who is asking before anything is rendered.
  const totals = await getSiteTotals();
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-16">
          <Link href="/dashboard" aria-label="ClientFlow overview"><Logo className="h-7" /></Link>
          <ButtonLink href="/dashboard" variant="secondary" size="sm">Back to app</ButtonLink>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-16 sm:px-6 lg:pt-8">
        <PageHeader title="Site admin" description="Everyone using ClientFlow. Only you can open this page. Times are in Lagos time." />
        <dl className="mb-6 grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-white shadow-card lg:grid-cols-4">
          {([["Users", totals.users], ["Joined in the last 7 days", totals.recent], ["Workspaces", totals.workspaces], ["Contact messages", totals.messages]] as const).map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end p-4 sm:p-5"><dt className="text-[13px] text-muted">{label}</dt><dd className="tabular text-2xl font-semibold">{value}</dd></div>
          ))}
        </dl>
        <nav aria-label="Admin sections" className="mb-4 flex gap-1">
          {VIEWS.map(({ id, label }) => (
            <Link key={id} href={`/admin?view=${id}`} aria-current={view === id ? "page" : undefined}
              className={cn("flex h-10 items-center rounded-lg px-3.5 text-sm font-medium transition-colors", view === id ? "bg-brand-50 text-brand-800" : "text-gray-600 hover:bg-gray-100 hover:text-ink")}>{label}</Link>
          ))}
        </nav>
        {view === "users" ? <Users page={page} search={searchTerm(params.q)} params={params} /> : view === "messages" ? <Messages page={page} params={params} /> : <Events page={page} params={params} />}
      </main>
    </div>
  );
}

type Params = Record<string, string | undefined>;

async function Users({ page, search, params }: { page: number; search: string; params: Params }) {
  const { items, total } = await getSiteUsers(page, search);
  return (
    <Card flush>
      <div className="p-4"><SearchInput placeholder="Search name or email" /></div>
      {items.length ? <><DataTable caption="Users" rows={items} columns={userColumns} /><Pagination page={page} total={total} path="/admin" params={params} /></>
        : <EmptyState icon={SearchX} title="No users match" action={<ButtonLink href="/admin" variant="secondary" size="sm">Show everyone</ButtonLink>} />}
    </Card>
  );
}

async function Messages({ page, params }: { page: number; params: Params }) {
  const { items, total } = await getContactMessages(page);
  return (
    <Card flush>
      {items.length ? (
        <>
          <ul className="divide-y divide-gray-100">
            {items.map((m) => (
              <li key={m.id} className="px-5 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4"><p className="font-medium">{m.name}</p><time dateTime={m.created_at} className="text-[13px] text-muted">{when(m.created_at)}</time></div>
                <a href={`mailto:${encodeURIComponent(m.email)}`} className="text-sm break-all text-brand-700 underline-offset-2 hover:underline">{m.email}</a>
                <p className="mt-2 max-w-prose text-sm break-words whitespace-pre-line">{m.message}</p>
              </li>
            ))}
          </ul>
          <Pagination page={page} total={total} path="/admin" params={params} />
        </>
      ) : <EmptyState icon={Mail} title="No messages yet">Anything sent through your contact page appears here.</EmptyState>}
    </Card>
  );
}

async function Events({ page, params }: { page: number; params: Params }) {
  const { items, total } = await getSiteActivity(page);
  return (
    <Card flush>
      {items.length ? <><DataTable caption="Recent activity" rows={items} columns={eventColumns} /><Pagination page={page} total={total} path="/admin" params={params} /></>
        : <EmptyState icon={Activity} title="Nothing has happened yet" />}
    </Card>
  );
}
