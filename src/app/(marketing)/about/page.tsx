import Link from "next/link";
import { Container, FinalCta, Lede } from "@/components/marketing/sections";
import { pageMeta } from "@/lib/marketing";

export const metadata = pageMeta("/about", "About", "Why ClientFlow exists and how we decide what goes in it.");

const PRINCIPLES = [
  ["Say what a number means", "Revenue is money received. Outstanding is what is owed today. Every report states how it counts, so you can check it."],
  ["Keep businesses apart", "Each workspace is closed to everyone but its members. The database itself enforces this, as well as the screens."],
  ["Never guess about money", "A payment counts when you record it or when the payment provider confirms it to us. Nothing else marks an invoice as paid."],
  ["Say what is not ready", "Planned plans are marked as planned. Integrations that are not connected say so."],
];

export default function AboutPage() {
  return (
    <>
      <Lede title="Small businesses deserve records they can trust">ClientFlow brings the scattered parts of running a business into one organised place.</Lede>
      <Container className="grid gap-10 pb-20 sm:pb-28 lg:grid-cols-[5fr_7fr] lg:gap-14">
        <div className="space-y-4 text-base text-gray-600"><p>Many small businesses run on chats, notebooks, bank alerts and a spreadsheet someone means to update. Each works alone. Together they make simple questions hard: who has not paid, what did we spend, did we make money?</p><p>Large accounting systems answer those questions, but they expect an accountant. ClientFlow is for the owner, the freelancer and the small team who need the answer today.</p><p>It is in early access. We are still learning what should come next, so <Link href="/contact" className="font-medium text-brand-700 underline underline-offset-4">tell us what is missing</Link>.</p></div>
        <div><h2 className="text-2xl font-semibold tracking-tight">How we build it</h2><dl className="mt-5 divide-y divide-line border-y border-line">{PRINCIPLES.map(([t, d]) => <div key={t} className="py-5"><dt className="text-base font-semibold">{t}</dt><dd className="mt-1 text-base text-gray-600">{d}</dd></div>)}</dl></div>
      </Container>
      <FinalCta />
    </>
  );
}
