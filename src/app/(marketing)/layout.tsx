import Link from "next/link";
import { Logo } from "@/components/brand";
import { MobileNav } from "@/components/marketing/mobile-nav";
import { Container } from "@/components/marketing/sections";
import { ButtonLink } from "@/components/ui/button";

const NAV = [{ href: "/#how-it-works", label: "How it works" }, { href: "/features", label: "Features" }, { href: "/pricing", label: "Pricing" }, { href: "/about", label: "About" }];
const FOOTER = [
  { title: "Product", links: [...NAV.slice(0, 3), { href: "/faq", label: "Questions" }] },
  { title: "Company", links: [NAV[3], { href: "/contact", label: "Contact" }] },
  { title: "Legal", links: [{ href: "/privacy", label: "Privacy" }, { href: "/terms", label: "Terms" }] },
  { title: "Account", links: [{ href: "/sign-in", label: "Sign in" }, { href: "/sign-up", label: "Create an account" }] },
];

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <a href="#content" className="sr-only z-50 rounded-lg bg-white p-3 focus:not-sr-only focus:absolute">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <Container className="flex h-16 items-center justify-between gap-6">
          <Link href="/" aria-label="ClientFlow home"><Logo /></Link>
          <nav aria-label="Main" className="hidden flex-1 md:block"><ul className="flex gap-1">{NAV.map((l) => <li key={l.href}><Link href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:text-ink">{l.label}</Link></li>)}</ul></nav>
          <div className="hidden gap-2 md:flex"><ButtonLink href="/sign-in" variant="ghost">Sign in</ButtonLink><ButtonLink href="/sign-up">Get started</ButtonLink></div>
          <MobileNav links={NAV} />
        </Container>
      </header>
      <main id="content" className="flex-1">{children}</main>
      <footer className="border-t border-line">
        <Container className="grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.4fr_2fr]">
          <div><Logo /><p className="mt-4 max-w-xs text-gray-600">Customers, invoices, payments and expenses in one organised workspace.</p></div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">{FOOTER.map((g) => <nav key={g.title} aria-label={g.title}><h2 className="text-sm font-semibold tracking-normal">{g.title}</h2><ul className="mt-2">{g.links.map((l) => <li key={l.href}><Link href={l.href} className="inline-block py-1.5 text-gray-600 hover:text-ink">{l.label}</Link></li>)}</ul></nav>)}</div>
        </Container>
        <Container className="border-t border-line py-6 text-[13px] text-muted">© {new Date().getFullYear()} ClientFlow</Container>
      </footer>
    </div>
  );
}
