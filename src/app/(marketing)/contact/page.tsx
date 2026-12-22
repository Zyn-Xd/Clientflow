import Link from "next/link";
import { ContactForm } from "@/components/marketing/contact-form";
import { Container, Lede } from "@/components/marketing/sections";
import { pageMeta } from "@/lib/marketing";

export const metadata = pageMeta("/contact", "Contact", "Ask a question about ClientFlow or tell us what is missing.");

export default function ContactPage() {
  return (
    <>
      <Lede title="Talk to us">Ask a question, report a problem or tell us what would make ClientFlow useful to you.</Lede>
      <Container className="grid gap-12 pb-20 sm:pb-28 lg:grid-cols-[7fr_4fr] lg:gap-20">
        <ContactForm />
        <div className="space-y-4 text-base text-gray-600"><p>Many answers are already on the <Link href="/faq" className="font-medium text-brand-700 underline underline-offset-4">questions page</Link>.</p><p>Please do not send passwords, card numbers or bank PINs. We will never ask for them.</p></div>
      </Container>
    </>
  );
}
