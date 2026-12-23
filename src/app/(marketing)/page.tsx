import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Controls } from "@/components/marketing/home/controls";
import { HeroStage } from "@/components/marketing/home/hero-stage";
import { HowItWorks } from "@/components/marketing/home/how-it-works";
import { MobileCta } from "@/components/marketing/home/mobile-cta";
import { MotionRoot } from "@/components/marketing/home/motion-root";
import { PaymentDemo } from "@/components/marketing/home/payment-demo";
import { RolePicker } from "@/components/marketing/home/role-picker";
import { Statement } from "@/components/marketing/home/statement";
import { Tour } from "@/components/marketing/home/tour";
import { Phone } from "@/components/marketing/phone";
import { Container, FaqList, FinalCta, Plans } from "@/components/marketing/sections";
import { ButtonLink } from "@/components/ui/button";
import { FAQS } from "@/lib/marketing";
import { PAYMENT_METHODS } from "@/lib/options";
import customerPhone from "../../../public/product/customer-mobile.png";
import customer from "../../../public/product/customer.png";
import dashboardPhone from "../../../public/product/dashboard-mobile.png";
import dashboard from "../../../public/product/dashboard.png";
import invoicePhone from "../../../public/product/invoice-mobile.png";
import invoice from "../../../public/product/invoice.png";
import reportsPhone from "../../../public/product/reports-mobile.png";
import reports from "../../../public/product/reports.png";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const TOUR = [
  { label: "Customers", title: "Know a customer before you pick up the phone", text: "Open a customer and see what they bought, what they paid and what is still owed.", points: ["Search by name, company, phone or email", "Keep notes the whole team can read", "Start an invoice from the customer’s page"], wide: customer, phone: customerPhone, alt: "A customer page in ClientFlow showing contact details, amount paid, amount owed and recent invoices" },
  { label: "Invoices", title: "Send an invoice, then see where it stands", text: "Draft, sent, part paid, paid or overdue. The status follows the money and the due date, so nobody has to update it.", points: ["Totals are worked out for you", "Share by link, WhatsApp, PDF or email", "Overdue invoices rise to the top of your day"], wide: invoice, phone: invoicePhone, alt: "An invoice in ClientFlow with its status, line items, total and balance" },
  { label: "Reports", title: "Find out if the month made money", text: "Revenue counts only what customers have actually paid. Take away expenses and you have the answer.", points: ["Pick any date range", "See where the money went by category", "Export to CSV or PDF for your accountant"], wide: reports, phone: reportsPhone, alt: "The profit and loss report in ClientFlow with revenue, expenses and net income over time" },
];

// The figures in the dashboard screenshot. Width is relative to the largest.
const EXPENSES = [
  ["Rent & utilities", "₦290,533.32", 100], ["Salaries & wages", "₦280,000.00", 96.4], ["Marketing", "₦93,000.00", 32],
  ["Supplies & stock", "₦68,200.00", 23.5], ["Software & internet", "₦63,500.00", 21.9],
] as const;

// Definitions match the ones the app's own reports print.
const TERMS = [
  ["Revenue", "Money customers have actually paid you. An unpaid invoice does not count yet."],
  ["Outstanding", "What customers still owe you today, across all unpaid invoices."],
  ["Overdue", "An unpaid invoice whose due date has passed."],
  ["Net income", "Revenue minus the expenses you recorded in the same period."],
] as const;

const screen = "overflow-hidden rounded-xl border border-white/20 bg-canvas shadow-[0_40px_80px_-24px_rgb(0_0_0/0.45)]";
const dashboardAlt = "The ClientFlow dashboard showing revenue, expenses, net income, amounts owed and recent activity";
const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

export default function HomePage() {
  return (
    <MotionRoot>
      <section id="opening" className="relative overflow-hidden">
        <div aria-hidden className="absolute inset-x-0 top-0 bottom-0 bg-brand-950 sm:bottom-64" />
        <Container className="relative pt-12 text-center sm:pt-20 sm:pb-10 sm:text-left">
          <h1 className="max-w-4xl text-[2.7rem] leading-[1.04] font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl">
            <span className="settle sm:block">Everything your business</span> <span className="settle sm:block" style={delay(100)}>needs, in one place.</span>
          </h1>
          <p className="settle mt-5 max-w-2xl text-base text-pretty text-brand-100 sm:mt-6 sm:text-lg" style={delay(200)}>Manage customers, invoices, payments, expenses and business performance without juggling multiple tools.</p>
          <div className="settle mt-8 flex flex-col gap-3 sm:flex-row" style={delay(300)}>
            <ButtonLink href="/sign-up" size="lg" variant="secondary" className="border-white text-brand-800">Get started for free</ButtonLink>
            <ButtonLink href="#how-it-works" size="lg" variant="ghost" className="border border-white/30 text-white hover:bg-white/10 hover:text-white">See how it works</ButtonLink>
          </div>
          <p className="settle mt-4 text-sm text-brand-100" style={delay(360)}>Free during early access. No card needed.</p>
          <figure className="settle mt-10 text-left sm:mt-14" style={delay(420)}>
            <HeroStage>
              <div className={`${screen} hidden sm:block`}><Image src={dashboard} alt={dashboardAlt} sizes="(min-width: 1200px) 1120px, 100vw" preload className="h-auto w-full" /></div>
              <div className="-mb-16 sm:hidden"><Phone eager src={dashboardPhone} alt={dashboardAlt} className="mx-auto max-w-72" /></div>
              <div className="settle absolute top-[21%] -right-1 rounded-xl bg-white px-4 py-3 shadow-pop sm:hidden" style={delay(1300)}>
                <p className="text-xs text-muted">Payment received</p><p className="tabular text-base font-semibold">₦225,750.00</p>
              </div>
              <div className="settle absolute top-[64%] -left-5 hidden rounded-xl border border-line bg-white px-5 py-4 shadow-pop lg:block" style={delay(1300)}>
                <p className="text-[13px] text-muted">Payment received</p><p className="tabular text-xl font-semibold">₦225,750.00</p><p className="text-[13px] text-brand-700">INV-0024, bank transfer</p>
              </div>
            </HeroStage>
          </figure>
        </Container>
      </section>

      <Container className="py-16 sm:py-32">
        <Statement className="max-w-5xl text-[1.75rem] leading-[1.25] font-semibold tracking-tight text-balance sm:text-5xl sm:leading-[1.15]" text="A sale starts as a chat, becomes an invoice, turns into a transfer and ends up in a notebook. By month end, nobody is sure who has paid. ClientFlow keeps the whole trail together." />
      </Container>

      <section id="how-it-works" className="scroll-mt-16 border-t border-line">
        <Container className="py-16 sm:py-28">
          <h2 className="reveal max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">How ClientFlow works</h2>
          <p className="reveal mt-4 mb-8 max-w-2xl text-lg text-gray-600 sm:mb-12">Five steps take you from signing up to knowing whether the month made money.</p>
          <HowItWorks />
          <div className="mt-14 sm:mt-20">
            <h3 className="text-xl font-semibold sm:text-2xl">What the numbers mean</h3>
            <dl className="mt-5 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-4">{TERMS.map(([term, meaning]) => <div key={term} className="border-t border-line py-4 sm:py-5"><dt className="text-base font-semibold text-brand-800">{term}</dt><dd className="mt-1 text-base text-gray-600">{meaning}</dd></div>)}</dl>
          </div>
        </Container>
      </section>

      <section className="border-y border-line bg-canvas">
        <Container className="py-16 sm:py-28">
          <h2 className="reveal max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">Record a payment and watch the totals follow</h2>
          <p className="reveal mt-4 mb-7 max-w-2xl sm:mb-10 text-lg text-gray-600">Each payment belongs to an invoice, so the balance, status and dashboard update together. Try it.</p>
          <PaymentDemo />
        </Container>
      </section>

      <Container className="py-16 lg:py-0"><Tour steps={TOUR} /></Container>

      <section className="border-t border-line bg-canvas">
        <Container className="py-16 sm:py-28">
          <h2 className="reveal max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">Keep up with expenses and sales from anywhere</h2>
          <div className="mt-10 grid gap-5 lg:grid-cols-[7fr_5fr] lg:grid-rows-[auto_1fr]">
            <div className="reveal rounded-2xl border border-line bg-white p-6 sm:p-8">
              <h3 className="text-xl font-semibold">See what you spent, and on what</h3>
              <p className="mt-2 text-base text-gray-600">Sort expenses by category and attach the receipt.</p>
              <ul className="mt-7 space-y-4">{EXPENSES.map(([name, amount, width]) => <li key={name}><div className="flex justify-between gap-4"><span className="text-gray-700">{name}</span><span className="tabular font-medium">{amount}</span></div><div aria-hidden className="mt-2 h-2 rounded-full bg-gray-100"><div className="fill-in h-full rounded-full bg-brand-600" style={{ width: `${width}%` }} /></div></li>)}</ul>
            </div>
            <div className="reveal flex flex-col overflow-hidden rounded-2xl bg-brand-800 px-6 pt-6 text-white sm:px-8 sm:pt-8 lg:row-span-2">
              <h3 className="text-xl font-semibold">Record a sale at the counter</h3>
              <p className="mt-2 mb-10 text-base text-brand-100">ClientFlow runs in your phone’s browser, with a layout made for it. There is nothing to install.</p>
              <div className="relative mx-auto mt-auto aspect-[100/112] w-full max-w-sm">
                <div className="fan-out absolute top-[8%] -right-[4%] w-[72%]"><Phone src={invoicePhone} alt="An invoice open in ClientFlow on a phone" /></div>
                <div className="absolute top-0 left-0 w-[78%]"><Phone src={dashboardPhone} alt="The ClientFlow dashboard on a phone" /></div>
              </div>
            </div>
            <div className="reveal rounded-2xl border border-line bg-white p-6 sm:p-8">
              <h3 className="text-xl font-semibold">Take payment however it comes</h3>
              <p className="mt-2 text-base text-gray-600">Record any of these yourself. Customers can also pay online through Flutterwave once it is switched on.</p>
              <ul className="mt-5 flex flex-wrap gap-2">{PAYMENT_METHODS.map((p) => <li key={p.value} className="rounded-lg bg-brand-50 px-3 py-1.5 font-medium text-brand-800">{p.label}</li>)}</ul>
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-brand-950 text-white">
        <Container className="grid gap-8 py-16 sm:gap-10 sm:py-28 lg:grid-cols-[5fr_7fr] lg:gap-14">
          <div className="reveal"><h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">Share the work without sharing the profit</h2><p className="mt-5 text-lg text-brand-100">Give each person a role. Choose one to see what it allows.</p></div>
          <RolePicker />
        </Container>
      </section>

      <Container className="py-16 sm:py-28"><Controls /></Container>

      <section className="border-y border-line bg-canvas"><Container className="py-16 sm:py-24"><h2 className="text-3xl font-semibold tracking-tight">Free while in early access</h2><p className="mt-3 mb-7 text-base text-gray-600 sm:mb-10">Use all of it now. Paid plans come later.</p><Plans /></Container></section>

      <Container className="grid gap-8 py-16 sm:py-24 lg:grid-cols-[5fr_7fr] lg:gap-14">
        <div><h2 className="text-3xl font-semibold tracking-tight">Questions people ask first</h2><Link href="/faq" className="mt-4 inline-flex items-center gap-1.5 text-base font-medium text-brand-700 hover:underline">All questions<ArrowRight aria-hidden className="size-4" /></Link></div>
        <FaqList items={[FAQS.start[1], FAQS.start[3], FAQS.invoices[1], FAQS.invoices[2], FAQS.data[0]]} />
      </Container>
      <FinalCta />
      <MobileCta />
    </MotionRoot>
  );
}
