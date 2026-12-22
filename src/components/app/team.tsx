"use client";
import { useState, useTransition } from "react";
import { Copy, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmButton, Dialog } from "@/components/ui/dialog";
import { Field, FormError, Input, Select } from "@/components/ui/form";
import { toast } from "@/components/ui/toast";
import { useActionForm } from "@/hooks/use-action-form";
import { changeRole, inviteMember, removeMember, resendInvitation, revokeInvitation, transferOwnership, type InviteResult } from "@/lib/actions/team";
import { assignableRoles, ROLE_INFO, type Role } from "@/lib/permissions";
import { inviteSchema } from "@/lib/validations";

function InviteLink({ result, onDone }: { result: InviteResult; onDone: () => void }) {
  return (
    <div className="space-y-4">
      <p className="text-sm">{result.emailed ? <>We emailed an invitation to <strong className="font-medium">{result.email}</strong>. You can also share this link with them.</> : <>No email was sent, because email is not set up or could not be delivered. Share this link with <strong className="font-medium">{result.email}</strong> yourself.</>}</p>
      <div className="flex gap-2"><Input readOnly aria-label="Invitation link" value={result.link} onFocus={(e) => e.target.select()} /><Button variant="secondary" onClick={() => navigator.clipboard.writeText(result.link).then(() => toast.success("Link copied"), () => toast.error("Select the link and copy it by hand"))}><Copy />Copy</Button></div>
      <p className="text-[13px] text-muted">It works once, for that email address only, for seven days. It will not be shown again.</p>
      <div className="flex justify-end"><Button onClick={onDone}>Done</Button></div>
    </div>
  );
}

export function InviteButton({ role }: { role: Role }) {
  const [open, setOpen] = useState(false), [result, setResult] = useState<InviteResult | null>(null);
  const close = () => { setOpen(false); setResult(null); };
  return (
    <>
      <Button onClick={() => setOpen(true)}><UserPlus />Invite member</Button>
      <Dialog open={open} onClose={close} title={result ? "Invitation created" : "Invite a team member"}>{result ? <InviteLink result={result} onDone={close} /> : <InviteForm role={role} onSuccess={setResult} />}</Dialog>
    </>
  );
}

function InviteForm({ role, onSuccess }: { role: Role; onSuccess: (r: InviteResult) => void }) {
  const { register, submit, errors, formError, submitting } = useActionForm<{ email: string; role: "admin" | "manager" | "staff" }, InviteResult>({ schema: inviteSchema, defaultValues: { email: "", role: "staff" }, action: inviteMember, onSuccess });
  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4">
      <Field label="Email" error={errors.email?.message}><Input type="email" autoFocus {...register("email")} /></Field>
      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-[13px] font-medium text-gray-700">Role</legend>
        {assignableRoles(role).map((r) => (
          <label key={r} className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 has-checked:border-brand-600 has-checked:bg-brand-50">
            <input type="radio" value={r} className="mt-1 accent-brand-700" {...register("role")} /><span className="text-sm"><span className="font-medium">{ROLE_INFO[r].label}</span><span className="block text-[13px] text-gray-600">{ROLE_INFO[r].description}</span></span>
          </label>
        ))}
      </fieldset>
      <FormError>{formError}</FormError>
      <div className="flex justify-end"><Button type="submit" loading={submitting}>Create invitation</Button></div>
    </form>
  );
}

export function RoleSelect({ userId, name, role, viewer }: { userId: string; name: string; role: Role; viewer: Role }) {
  const [pending, start] = useTransition();
  return (
    <Select aria-label={`Role for ${name}`} className="w-34" value={role} disabled={pending}
      onChange={(e) => { const next = e.target.value; start(async () => { const r = await changeRole(userId, next); if (r.ok) toast.success(`${name} is now ${ROLE_INFO[next as Role].label.toLowerCase()}`); else toast.error(r.error); }); }}>
      {assignableRoles(viewer).map((r) => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}
    </Select>
  );
}

export const RemoveMemberButton = ({ userId, name, self, workspace }: { userId: string; name: string; self: boolean; workspace: string }) => (
  <ConfirmButton size="sm" variant="ghost" trigger={self ? "Leave" : "Remove"} title={self ? `Leave ${workspace}?` : `Remove ${name}?`} confirmLabel={self ? "Leave workspace" : "Remove member"}
    description={self ? "You will lose access straight away and need a new invitation to return." : "They lose access straight away. Everything they recorded stays."} action={() => removeMember(userId)} onSuccess={() => toast.success(`${name} was removed`)} />
);

export function InvitationActions({ id, email }: { id: string; email: string }) {
  const [pending, start] = useTransition(), [result, setResult] = useState<InviteResult | null>(null);
  return (
    <div className="flex gap-1">
      <Button size="sm" variant="secondary" loading={pending} onClick={() => start(async () => { const r = await resendInvitation(id); if (r.ok) setResult(r.data); else toast.error(r.error); })}>Resend</Button>
      <ConfirmButton size="sm" variant="ghost" trigger="Revoke" title={`Revoke the invitation for ${email}?`} description="The link will stop working." confirmLabel="Revoke invitation" action={() => revokeInvitation(id)} onSuccess={() => toast.success("Invitation revoked")} />
      <Dialog open={!!result} onClose={() => setResult(null)} title="New invitation link">{result && <InviteLink result={result} onDone={() => setResult(null)} />}</Dialog>
    </div>
  );
}

export function TransferOwnership({ members, workspace }: { members: { id: string; name: string }[]; workspace: string }) {
  const [userId, setUserId] = useState(""), [password, setPassword] = useState("");
  return (
    <ConfirmButton trigger="Transfer ownership" title={`Transfer ownership of ${workspace}`} confirmLabel="Transfer ownership" description="The new owner gets full control, including settlement settings. You become an admin and cannot undo this yourself."
      action={() => transferOwnership(userId, password)} onSuccess={() => { setPassword(""); toast.success("Ownership transferred"); }}>
      <Field label="New owner"><Select value={userId} onChange={(e) => setUserId(e.target.value)}><option value="">Choose a member</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></Field>
      <Field label="Your password"><Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
    </ConfirmButton>
  );
}
