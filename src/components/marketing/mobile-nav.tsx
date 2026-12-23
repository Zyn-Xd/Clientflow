"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Menu, X } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";

export function MobileNav({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const wide = window.matchMedia("(min-width: 768px)");
    const onWide = () => wide.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); wide.removeEventListener("change", onWide); document.body.style.overflow = ""; };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div className="md:hidden">
      <Button variant="ghost" size="icon" className="-mr-2 size-11" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X className="size-6!" /> : <Menu className="size-6!" />}</Button>
      {open && (
        <div id="mobile-menu" className="menu-in absolute inset-x-0 top-full flex h-[calc(100dvh-4rem)] flex-col overflow-y-auto bg-white px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <nav aria-label="Main"><ul className="divide-y divide-line">{links.map((l) => <li key={l.href}><Link href={l.href} onClick={close} className="flex items-center justify-between py-4.5 text-2xl font-semibold tracking-tight">{l.label}<ChevronRight aria-hidden className="size-5 text-gray-400" /></Link></li>)}</ul></nav>
          <div className="mt-auto grid gap-3 pt-8"><ButtonLink href="/sign-up" size="lg" onClick={close}>Get started for free</ButtonLink><ButtonLink href="/sign-in" variant="secondary" size="lg" onClick={close}>Sign in</ButtonLink></div>
        </div>
      )}
    </div>
  );
}
