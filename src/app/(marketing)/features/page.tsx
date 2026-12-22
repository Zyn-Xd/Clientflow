import { Container, FinalCta, Lede, Points } from "@/components/marketing/sections";
import { pageMeta } from "@/lib/marketing";

export const metadata = pageMeta("/features", "Features", "Customer records, invoices, payments, expenses, reports and team permissions in one workspace.");

const FEATURES = [
  { title: "Dashboard", text: "The state of the business on one screen, for any date range.", points: ["Revenue, expenses and net income", "What customers owe, and how much is overdue", "Recent invoices, payments and activity"] },
  { title: "Customers", text: "One page per customer, with their full history.", points: ["Contact details, company, address and notes", "Total paid and total owed", "Archive old customers without losing their records", "Export the list to CSV"] },
  { title: "Invoices", text: "From draft to paid, with the sums done for you.", points: ["Line items, discount and tax", "Automatic numbering with your own prefix", "PDF, print, private link, WhatsApp and email", "Draft, sent, part paid, paid, overdue and cancelled"] },
  { title: "Payments", text: "Every naira tied to an invoice, or recorded as a direct sale.", points: ["Cash, transfer, POS, card and more", "Part payments, with a running balance", "Online payment through Flutterwave, once it is switched on", "Mistakes are voided with a reason, never erased"] },
  { title: "Expenses", text: "What goes out, sorted by category.", points: ["Attach a photo or PDF of the receipt", "Filter by category and date", "Receipts are private to your workspace"] },
  { title: "Reports", text: "Figures you can explain, because each report says how it counts.", points: ["Profit and loss, revenue and expenses", "Paid and outstanding invoices", "Customers: total, new, top and what they bought", "Export to CSV or PDF, or print"] },
  { title: "Team", text: "Bring people in without giving everything away.", points: ["Owner, admin, manager and staff roles", "Invitations tied to one email address", "Remove access straight away"] },
  { title: "Notifications", text: "A nudge when something needs you.", points: ["Payments received, invoices due and overdue", "Choose which ones you want", "Email copies, once email is switched on"] },
];

export default function FeaturesPage() {
  return (
    <>
      <Lede title="The everyday work of running a business, kept together">Everything below works today. Where something needs a payment or email provider connected first, we say so.</Lede>
      <Container className="pb-20 sm:pb-28"><div className="divide-y divide-line border-t border-line">{FEATURES.map((f) => <section key={f.title} className="grid gap-5 py-10 md:grid-cols-[5fr_7fr] md:gap-14"><div><h2 className="text-2xl font-semibold tracking-tight">{f.title}</h2><p className="mt-2 text-base text-gray-600">{f.text}</p></div><Points items={f.points} /></section>)}</div></Container>
      <FinalCta />
    </>
  );
}
