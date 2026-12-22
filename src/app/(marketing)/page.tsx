import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChartColumn, CreditCard, FileText, Receipt, ShieldCheck, Users } from "lucide-react";
import { Preview } from "@/components/marketing/preview";
import { Container, FaqList, FinalCta, Plans, Points } from "@/components/marketing/sections";
import { ButtonLink } from "@/components/ui/button";
import { FAQS } from "@/lib/marketing";
import customerPhone from "../../../public/product/customer-mobile.png";
import customer from "../../../public/product/customer.png";
import dashboardPhone from "../../../public/product/dashboard-mobile.png";
import dashboard from "../../../public/product/dashboard.png";
import invoicePhone from "../../../public/product/invoice-mobile.png";
import invoice from "../../../public/product/invoice.png";
import reportsPhone from "../../../public/product/reports-mobile.png";
import reports from "../../../public/product/reports.png";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const FEATURES = [
  { icon: Users, title: "Customers", text: "Contact details, notes and every invoice and payment, on one page per customer." },
  { icon: FileText, title: "Invoices", text: "Line items, discounts and tax, then a PDF or a private link to share." },
  { icon: CreditCard, title: "Payments", text: "Cash, transfer, POS or online. Part payments update the balance for you." },
  { icon: Receipt, title: "Expenses", text: "What you spent, on what, with the receipt attached." },
  { icon: ChartColumn, title: "Reports", text: "Profit and loss, revenue, who owes you and who buys most." },
  { icon: ShieldCheck, title: "Team access", text: "Invite staff and decide who can record money, see totals or change settings." },
];

const SECTIONS = [
  { title: "Know a customer before you pick up the phone", text: "Open a customer and see what they bought, what they paid and what is still owed.", points: ["Search by name, company, phone or email", "Keep notes the whole team can read", "Start an invoice from the customer’s page"], wide: customer, phone: customerPhone, alt: "A customer page in ClientFlow showing contact details, amount paid, amount owed and recent invoices" },
  { title: "Send an invoice, then see where it stands", text: "Draft, sent, part paid, paid or overdue. The status follows the money and the due date, so nobody has to update it.", points: ["Totals are worked out for you", "Share by link, WhatsApp, PDF or email", "Overdue invoices rise to the top of your day"], wide: invoice, phone: invoicePhone, alt: "An invoice in ClientFlow with its status, line items, total and balance" },
  { title: "Find out if the month made money", text: "Revenue counts only what customers have actually paid. Take away expenses and you have the answer.", points: ["Pick any date range", "See where the money went by category", "Export to CSV or PDF for your accountant"], wide: reports, phone: reportsPhone, alt: "The profit and loss report in ClientFlow with revenue, expenses and net income over time" },
];

const BENEFITS = [
  ["Fewer forgotten invoices", "Due and overdue invoices are listed on the dashboard and in your notifications."],
  ["One version of the numbers", "The dashboard, reports and exports all use the same records and the same definitions."],
  ["Staff see what they need", "A staff member can add customers and draft work without seeing your profit."],
  ["Works where you work", "The phone version is laid out for a phone, so you can record a sale at the counter."],
];

export default function HomePage() {
  return (
    <>
      <Container className="pt-14 sm:pt-20">
        <h1 className="max-w-4xl text-[2.6rem] leading-[1.05] font-semibold tracking-tight sm:text-6xl lg:text-7xl">Everything your business needs, in one place.</h1>
        <p className="mt-6 max-w-2xl text-lg text-gray-600">Manage customers, invoices, payments, expenses and business performance without juggling multiple tools.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row"><ButtonLink href="/sign-up" size="lg">Get started for free</ButtonLink><ButtonLink href="/features" size="lg" variant="secondary">Explore features</ButtonLink></div>
        <Preview priority className="mt-14" wide={dashboard} phone={dashboardPhone} alt="The ClientFlow dashboard showing revenue, expenses, net income, amounts owed and recent activity" caption="The ClientFlow dashboard, showing the demo workspace. All names and figures are sample data." />
      </Container>

      <Container className="grid gap-6 py-20 sm:py-28 lg:grid-cols-2 lg:gap-16">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Records you can rely on when it is time to follow up</h2>
        <div className="space-y-4 text-lg text-gray-600"><p>A sale starts as a chat, becomes an invoice, turns into a transfer and ends up in a notebook. By month end, nobody is sure who has paid.</p><p>ClientFlow keeps that whole trail together. Each payment belongs to an invoice, each invoice to a customer, and your reports are built from those same records.</p></div>
      </Container>

      <section className="border-y border-line bg-canvas">
        <Container className="py-20 sm:py-24">
          <h2 className="text-3xl font-semibold tracking-tight">What you can do today</h2>
          <ul className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">{FEATURES.map((f) => <li key={f.title}><f.icon aria-hidden className="size-5 text-brand-700" /><h3 className="mt-3 text-base font-semibold">{f.title}</h3><p className="mt-1 text-base text-gray-600">{f.text}</p></li>)}</ul>
        </Container>
      </section>

      {SECTIONS.map((s) => (
        <Container key={s.title} className="grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-[5fr_7fr] lg:gap-14">
          <div><h2 className="text-3xl font-semibold tracking-tight">{s.title}</h2><p className="mt-4 mb-6 text-base text-gray-600">{s.text}</p><Points items={s.points} /></div>
          <Preview wide={s.wide} phone={s.phone} alt={s.alt} caption="Demo workspace, sample data" sizes="(min-width: 1024px) 620px, 100vw" />
        </Container>
      ))}

      <section className="border-t border-line">
        <Container className="grid gap-10 py-20 sm:py-24 lg:grid-cols-[5fr_7fr] lg:gap-14">
          <h2 className="text-3xl font-semibold tracking-tight">What changes when it is all together</h2>
          <dl className="divide-y divide-line border-y border-line">{BENEFITS.map(([title, text]) => <div key={title} className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-6"><dt className="text-base font-semibold">{title}</dt><dd className="text-base text-gray-600">{text}</dd></div>)}</dl>
        </Container>
      </section>

      <section className="border-y border-line bg-canvas"><Container className="py-20 sm:py-24"><h2 className="text-3xl font-semibold tracking-tight">Free while in early access</h2><p className="mt-3 mb-10 text-base text-gray-600">Use all of it now. Paid plans come later.</p><Plans /></Container></section>

      <Container className="grid gap-8 py-20 sm:py-24 lg:grid-cols-[5fr_7fr] lg:gap-14">
        <div><h2 className="text-3xl font-semibold tracking-tight">Questions people ask first</h2><Link href="/faq" className="mt-4 inline-flex items-center gap-1.5 text-base font-medium text-brand-700 hover:underline">All questions<ArrowRight aria-hidden className="size-4" /></Link></div>
        <FaqList items={[FAQS.start[1], FAQS.start[2], FAQS.invoices[1], FAQS.invoices[2], FAQS.data[0]]} />
      </Container>
      <FinalCta />
    </>
  );
}
