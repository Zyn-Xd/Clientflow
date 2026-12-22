"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ChartColumn, FileText, LayoutDashboard, Menu as MenuIcon, PanelLeftClose, PanelLeftOpen, ReceiptText, Settings, Users, UsersRound, WalletCards, X } from "lucide-react";
import { Logo, Mark } from "@/components/brand";
import { cn } from "@/lib/utils";
import { roleCan, type Permission, type Role } from "@/lib/permissions";

const ITEMS: { href: string; label: string; icon: typeof Bell; permission?: Permission }[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users, permission: "customers.view" },
  { href: "/invoices", label: "Invoices", icon: FileText, permission: "invoices.view" },
  { href: "/payments", label: "Payments", icon: WalletCards, permission: "payments.view" },
  { href: "/expenses", label: "Expenses", icon: ReceiptText, permission: "expenses.view" },
  { href: "/reports", label: "Reports", icon: ChartColumn, permission: "reports.view" },
  { href: "/team", label: "Team", icon: UsersRound, permission: "team.view" },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
];
const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);
export const SIDEBAR_COOKIE = "cf_sidebar";

function NavList({ role, unread, collapsed, onNavigate }: { role: Role; unread: number; collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-0.5">
      {ITEMS.filter((i) => !i.permission || roleCan(role, i.permission)).map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        const badge = href === "/notifications" && unread > 0;
        return (
          <li key={href}>
            <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} title={collapsed ? label : undefined}
              className={cn("relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors lg:h-9", active ? "bg-brand-50 text-brand-800" : "text-gray-600 hover:bg-gray-100 hover:text-ink", collapsed && "justify-center px-0")}>
              <Icon className={cn("size-4.5 shrink-0", active ? "text-brand-700" : "text-gray-500")} strokeWidth={1.8} aria-hidden />
              <span className={collapsed ? "sr-only" : "flex-1"}>{label}</span>
              {badge && (collapsed ? <span className="absolute top-1.5 right-2 size-2 rounded-full bg-brand-600" /> : <span className="tabular rounded-md bg-brand-700 px-1.5 text-xs leading-5 text-white">{unread > 99 ? "99+" : unread}<span className="sr-only"> unread</span></span>)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Sidebar({ role, unread, defaultCollapsed, switcher }: { role: Role; unread: number; defaultCollapsed: boolean; switcher: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const toggle = () => {
    setCollapsed(!collapsed);
    document.cookie = `${SIDEBAR_COOKIE}=${collapsed ? "" : "1"}; path=/; max-age=31536000; samesite=lax`;
  };
  return (
    <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-white transition-[width] duration-200 lg:flex print:hidden", collapsed ? "w-17" : "w-60")}>
      <div className={cn("flex h-16 items-center", collapsed ? "justify-center" : "px-5")}>
        <Link href="/dashboard" aria-label="ClientFlow overview">{collapsed ? <Mark /> : <Logo className="h-7" />}</Link>
      </div>
      {!collapsed && <div className="px-3 pb-3">{switcher}</div>}
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-1"><NavList role={role} unread={unread} collapsed={collapsed} /></nav>
      <div className="border-t border-line p-3">
        <button type="button" onClick={toggle} aria-expanded={!collapsed} className={cn("flex h-9 w-full items-center gap-3 rounded-lg px-3 text-sm text-gray-600 hover:bg-gray-100 hover:text-ink", collapsed && "justify-center px-0")}>
          {collapsed ? <PanelLeftOpen className="size-4.5" aria-hidden /> : <PanelLeftClose className="size-4.5" aria-hidden />}
          <span className={collapsed ? "sr-only" : ""}>{collapsed ? "Expand sidebar" : "Collapse"}</span>
        </button>
      </div>
    </aside>
  );
}

/** Phones and tablets: a drawer for everything, and a bottom bar for the pages used most. */
export function MobileNav({ role, unread, switcher }: { role: Role; unread: number; switcher: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", close); document.body.style.overflow = ""; };
  }, [open]);
  const tabs = ITEMS.filter((i) => ["/dashboard", "/customers", "/invoices", "/payments"].includes(i.href) && (!i.permission || roleCan(role, i.permission)));
  const tab = "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium";
  return (
    <div className="lg:hidden print:hidden">
      <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(tab, active ? "text-brand-700" : "text-gray-600")}><Icon className="size-5" strokeWidth={1.8} aria-hidden />{label}</Link>;
        })}
        <button type="button" onClick={() => setOpen(true)} aria-expanded={open} className={cn(tab, "relative text-gray-600")}>
          <MenuIcon className="size-5" strokeWidth={1.8} aria-hidden />More
          {unread > 0 && <span className="absolute top-2.5 left-1/2 ml-2 size-2 rounded-full bg-brand-600"><span className="sr-only">{unread} unread notifications</span></span>}
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="Menu">
            <motion.div className="absolute inset-0 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} onClick={() => setOpen(false)} />
            <motion.div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ duration: 0.2, ease: "easeOut" }}>
              <div className="flex h-16 items-center justify-between px-5"><Logo className="h-7" /><button type="button" autoFocus onClick={() => setOpen(false)} aria-label="Close menu" className="-mr-2 rounded-lg p-2 text-muted"><X className="size-5" /></button></div>
              <div className="px-3 pb-3">{switcher}</div>
              <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-6"><NavList role={role} unread={unread} onNavigate={() => setOpen(false)} /></nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
