import { Container, FaqList, FinalCta, Lede, Plans } from "@/components/marketing/sections";
import { FAQS, pageMeta } from "@/lib/marketing";

export const metadata = pageMeta("/pricing", "Pricing", "ClientFlow is free during early access. See the paid plans we are proposing for later.");

export default function PricingPage() {
  return (
    <>
      <Lede title="Free while we are in early access">Use every feature without a card. Below is what we have in mind for later.</Lede>
      <Container className="pb-20"><Plans /></Container>
      <Container className="grid gap-8 pb-20 sm:pb-28 lg:grid-cols-[5fr_7fr] lg:gap-14"><h2 className="text-3xl font-semibold tracking-tight">About paying</h2><FaqList items={[FAQS.start[1], FAQS.invoices[1], FAQS.data[1]]} /></Container>
      <FinalCta />
    </>
  );
}
