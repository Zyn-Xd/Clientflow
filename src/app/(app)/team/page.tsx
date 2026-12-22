import type { Metadata } from "next";
import { Check, Minus } from "lucide-react";
import { InvitationActions, InviteButton, RemoveMemberButton, RoleSelect, TransferOwnership } from "@/components/app/team";
import { Avatar, Badge, Card, PageHeader } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { assignableRoles, roleCan, ROLE_INFO, ROLES, type Permission } from "@/lib/permissions";
import { publicUrl } from "@/lib/storage-url";

export const metadata: Metadata = { title: "Team" };

const ABILITIES: [string, Permission][] = [
  ["Add and edit customers", "customers.write"], ["Create and send invoices", "invoices.write"], ["Archive customers, cancel invoices", "invoices.cancel"], ["Record and void payments", "payments.write"],
  ["Manage expenses", "expenses.write"], ["See reports and money totals", "reports.view"], ["Invite and manage members", "team.manage"], ["Change workspace settings", "settings.manage"], ["Manage admins and ownership", "workspace.own"],
];

export default async function TeamPage() {
  const { supabase, workspace, user, role, can } = await requireContext("team.view");
  const manage = can("team.manage");
  const [members, invitations] = await Promise.all([
    supabase.from("workspace_members").select("user_id, role, created_at, profile:profiles(full_name, email, avatar_path)").eq("workspace_id", workspace.id).order("created_at"),
    manage ? supabase.from("invitations").select("id, email, role, expires_at").eq("workspace_id", workspace.id).is("accepted_at", null).is("revoked_at", null).order("created_at", { ascending: false }) : null,
  ]);
  if (members.error) throw new Error("Could not load your team.", { cause: members.error });
  const people = members.data.map((m) => ({ ...m, name: m.profile.full_name || m.profile.email }));
  const allowed = assignableRoles(role);
  const now = new Date().toISOString();
  return (
    <>
      <PageHeader title="Team" description="Who can work in this workspace, and what they can do">{manage && <InviteButton role={role} />}</PageHeader>
      <div className="space-y-4">
        <Card title="Members" flush>
          <ul className="divide-y divide-gray-100 border-t border-gray-100">
            {people.map((m) => {
              const self = m.user_id === user.id, editable = manage && !self && allowed.includes(m.role);
              return (
                <li key={m.user_id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5">
                  <Avatar name={m.name} src={publicUrl("avatars", m.profile.avatar_path)} className="size-9" />
                  <div className="min-w-40 flex-1"><p className="truncate font-medium">{m.name}{self && <span className="font-normal text-muted"> (you)</span>}</p><p className="truncate text-[13px] text-muted">{m.profile.email} · joined {formatDate(m.created_at)}</p></div>
                  {editable ? <RoleSelect userId={m.user_id} name={m.name} role={m.role} viewer={role} /> : <Badge tone={m.role === "owner" ? "green" : "gray"}>{ROLE_INFO[m.role].label}</Badge>}
                  {(editable || (self && role !== "owner")) && <RemoveMemberButton userId={m.user_id} name={m.name} self={self} workspace={workspace.name} />}
                </li>
              );
            })}
          </ul>
        </Card>
        {invitations && (
          <Card title="Pending invitations" flush={!!invitations.data?.length}>
            {invitations.data?.length ? (
              <ul className="divide-y divide-gray-100 border-t border-gray-100">
                {invitations.data.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5">
                    <div className="min-w-40 flex-1"><p className="truncate font-medium">{i.email}</p><p className="text-[13px] text-muted">{ROLE_INFO[i.role].label} · {i.expires_at < now ? <span className="text-red-700">expired</span> : `expires ${formatDate(i.expires_at)}`}</p></div>
                    {allowed.includes(i.role) && <InvitationActions id={i.id} email={i.email} />}
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">No one is waiting to join.</p>}
          </Card>
        )}
        <Card title="What each role can do" flush>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-y border-line bg-gray-50/70 text-xs text-muted"><th scope="col" className="px-5 py-2.5 text-left font-medium">Ability</th>{ROLES.map((r) => <th key={r} scope="col" className="px-4 py-2.5 font-medium">{ROLE_INFO[r].label}</th>)}</tr></thead>
              <tbody className="divide-y divide-gray-100">{ABILITIES.map(([label, permission]) => <tr key={label}><th scope="row" className="min-w-52 px-5 py-2.5 text-left font-normal">{label}</th>{ROLES.map((r) => <td key={r} className="px-4 py-2.5">{roleCan(r, permission) ? <Check className="mx-auto size-4 text-brand-700" aria-label="Yes" /> : <Minus className="mx-auto size-4 text-gray-300" aria-label="No" />}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </Card>
        {role === "owner" && people.length > 1 && (
          <Card title="Ownership" description="Each workspace has exactly one owner. Transferring asks for your password."><TransferOwnership workspace={workspace.name} members={people.filter((m) => m.user_id !== user.id).map((m) => ({ id: m.user_id, name: m.name }))} /></Card>
        )}
      </div>
    </>
  );
}
