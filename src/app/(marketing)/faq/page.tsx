import { Container, FaqList, FinalCta, Lede } from "@/components/marketing/sections";
import { FAQS, pageMeta } from "@/lib/marketing";

export const metadata = pageMeta("/faq", "Questions and answers", "Answers about getting started with ClientFlow, invoices and payments, and your data.");

export default function FaqPage() {
  return (
    <>
      <Lede title="Questions and answers" />
      <Container className="space-y-14 pb-20 sm:pb-28">{([["Getting started", FAQS.start], ["Invoices and payments", FAQS.invoices], ["Your data", FAQS.data]] as const).map(([title, items]) => <section key={title} className="grid gap-5 lg:grid-cols-[5fr_7fr] lg:gap-14"><h2 className="text-2xl font-semibold tracking-tight">{title}</h2><FaqList items={items} /></section>)}</Container>
      <FinalCta />
    </>
  );
}
