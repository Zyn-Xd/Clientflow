"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function SettingsNav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
      <ul className="flex w-max gap-1 lg:w-auto lg:flex-col">
        {items.map((i) => <li key={i.href}><Link href={i.href} aria-current={pathname === i.href ? "page" : undefined} className={cn("block rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap", pathname === i.href ? "bg-gray-200/70 text-ink" : "text-gray-600 hover:bg-gray-100 hover:text-ink")}>{i.label}</Link></li>)}
      </ul>
    </nav>
  );
}
