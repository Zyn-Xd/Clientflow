"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";

export function MobileNav({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div className="md:hidden">
      <Button variant="ghost" size="icon" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X className="size-5!" /> : <Menu className="size-5!" />}</Button>
      {open && (
        <div id="mobile-menu" className="absolute inset-x-0 top-full border-b border-line bg-white px-5 pt-2 pb-6 shadow-pop">
          <nav aria-label="Main"><ul className="divide-y divide-gray-100">{links.map((l) => <li key={l.href}><Link href={l.href} onClick={close} className="block py-3.5 text-base font-medium">{l.label}</Link></li>)}</ul></nav>
          <div className="mt-4 grid grid-cols-2 gap-3"><ButtonLink href="/sign-in" variant="secondary" size="lg" onClick={close}>Sign in</ButtonLink><ButtonLink href="/sign-up" size="lg" onClick={close}>Get started</ButtonLink></div>
        </div>
      )}
    </div>
  );
}
