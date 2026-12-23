"use client";
import { useTransition } from "react";
import Link from "next/link";
import { Check, ChevronsUpDown, CircleUser, FilePlus2, LogOut, Plus, ReceiptText, ShieldCheck, UserPlus, WalletCards } from "lucide-react";
import { Menu, menuItem } from "@/components/ui/menu";
import { buttonClass } from "@/components/ui/button";
import { Avatar } from "@/components/ui/display";
import { signOut } from "@/lib/actions/auth";
import { switchWorkspace } from "@/lib/actions/workspace";
import { roleCan, ROLE_INFO, type Role } from "@/lib/permissions";

export type WorkspaceOption = { id: string; name: string; role: Role; logo: string | null };

export function WorkspaceSwitcher({ current, options }: { current: string; options: WorkspaceOption[] }) {
  const [pending, start] = useTransition();
  const active = options.find((o) => o.id === current)!;
  return (
    <Menu align="left" label="Switch workspace" className="flex w-full items-center gap-2.5 rounded-lg border border-line p-2 text-left transition-colors hover:bg-gray-50"
      trigger={<><Avatar name={active.name} src={active.logo} className="size-7 rounded-md" /><span className="min-w-0 flex-1 truncate text-sm font-medium">{active.name}</span><ChevronsUpDown className="size-4 text-muted" aria-hidden /></>}>
      <p className="px-2.5 pt-1.5 pb-1 text-xs text-muted">Workspaces</p>
      {options.map((o) => (
        <button key={o.id} type="button" disabled={pending} className={menuItem} onClick={() => start(() => switchWorkspace(o.id))}>
          <Avatar name={o.name} src={o.logo} className="size-6 rounded-md text-[10px]" />
          <span className="min-w-0 flex-1"><span className="block truncate">{o.name}</span><span className="block text-xs text-muted">{ROLE_INFO[o.role].label}</span></span>
          {o.id === current && <Check aria-label="Current" />}
        </button>
      ))}
      <div className="my-1.5 border-t border-line" />
      <Link href="/onboarding?new=1" className={menuItem}><Plus aria-hidden />Add workspace</Link>
    </Menu>
  );
}

export function UserMenu({ name, email, avatar, siteAdmin }: { name: string; email: string; avatar: string | null; siteAdmin: boolean }) {
  return (
    <Menu label="Your account" className="rounded-full" trigger={<Avatar name={name || email} src={avatar} className="size-9" />}>
      <div className="px-2.5 py-2"><p className="truncate text-sm font-medium">{name || "Your account"}</p><p className="truncate text-[13px] text-muted">{email}</p></div>
      <div className="my-1.5 border-t border-line" />
      <Link href="/settings/account" className={menuItem}><CircleUser aria-hidden />Account settings</Link>
      {siteAdmin && <Link href="/admin" className={menuItem}><ShieldCheck aria-hidden />Site admin</Link>}
      <form action={signOut}><button type="submit" className={menuItem}><LogOut aria-hidden />Sign out</button></form>
    </Menu>
  );
}

export function CreateMenu({ role }: { role: Role }) {
  return (
    <Menu label="Create new" className={buttonClass({}, "h-9 px-3")} trigger={<><Plus aria-hidden /><span className="hidden sm:inline">New</span></>}>
      {roleCan(role, "invoices.write") && <Link href="/invoices/new" className={menuItem}><FilePlus2 aria-hidden />Invoice</Link>}
      {roleCan(role, "customers.write") && <Link href="/customers/new" className={menuItem}><UserPlus aria-hidden />Customer</Link>}
      {roleCan(role, "payments.write") && <Link href="/payments/new" className={menuItem}><WalletCards aria-hidden />Payment or sale</Link>}
      {roleCan(role, "expenses.write") && <Link href="/expenses/new" className={menuItem}><ReceiptText aria-hidden />Expense</Link>}
    </Menu>
  );
}
