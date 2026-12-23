import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, Download, FileClock, History, LockKeyhole } from "lucide-react";

const CONTROLS = [
  { icon: Building2, title: "Each business is kept apart", text: "The database checks who you are and which workspace you belong to on every request." },
  { icon: History, title: "Changes have a name and a time", text: "Work on invoices, payments, expenses, customers and the team is written to an activity history." },
  { icon: FileClock, title: "Payments are voided, not deleted", text: "The original entry stays on record with the reason it was voided." },
  { icon: BadgeCheck, title: "Online payments are verified", text: "One counts only when Flutterwave confirms the status, amount, currency and reference." },
  { icon: LockKeyhole, title: "Receipts stay private", text: "Expense receipts open through links that expire after 60 seconds." },
  { icon: Download, title: "Your records can leave with you", text: "Export customers and reports as CSV, or save reports as PDF." },
];

// Worded as the app words them.
const LOG = [
  ["Recorded payment of NGN 225,750.00 on INV-0024", "Ada Dike", "18:05"], ["Marked as sent: invoice INV-0024", "Ada Dike", "16:40"],
  ["Tunde Bello changed from staff to manager", "Ada Dike", "14:12"], ["Added customer Ngozi Eze", "Tunde Bello", "11:05"],
];

/** What a finance or IT reviewer asks before a team adopts a tool. Every line describes current behaviour; see docs/ARCHITECTURE.md. */
export function Controls() {
  return (
    <div className="grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-14">
      <div>
        <h2 className="reveal text-3xl font-semibold tracking-tight sm:text-5xl">The controls your finance team will ask about</h2>
        <p className="reveal mt-4 text-lg text-gray-600">Know who changed what, and trust the total at the bottom.</p>
        <Link href="/contact" className="reveal mt-5 inline-flex items-center gap-1.5 py-1 text-base font-medium text-brand-700 hover:underline">Ask us about your requirements<ArrowRight aria-hidden className="size-4" /></Link>
        <div className="reveal mt-8 rounded-2xl border border-line bg-white p-5 shadow-pop sm:p-6">
          <h3 className="font-semibold">Activity</h3>
          <ol className="mt-4 space-y-4">
            {LOG.map(([what, who, when]) => <li key={what} className="reveal flex gap-3"><span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-600" /><div><p>{what}</p><p className="text-[13px] text-muted">{who}, {when}</p></div></li>)}
          </ol>
        </div>
      </div>
      <ul className="grid content-start gap-x-10 sm:grid-cols-2">
        {CONTROLS.map((c) => <li key={c.title} className="reveal flex gap-4 border-t border-line py-5 sm:block sm:py-7"><c.icon aria-hidden className="mt-0.5 size-6 shrink-0 text-brand-700" strokeWidth={1.75} /><div className="sm:mt-4"><h3 className="text-lg font-semibold">{c.title}</h3><p className="mt-1 text-base text-gray-600">{c.text}</p></div></li>)}
      </ul>
    </div>
  );
}
