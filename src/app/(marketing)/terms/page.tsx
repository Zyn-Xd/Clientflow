import { LegalPage } from "@/components/marketing/legal";
import { pageMeta } from "@/lib/marketing";

// Kept out of search results until the draft has been reviewed.
export const metadata = { ...pageMeta("/terms", "Terms and conditions (draft)", "Draft terms and conditions for ClientFlow."), robots: { index: false } };

export default function TermsPage() {
  return <LegalPage title="Terms and conditions" sections={[
    { title: "The agreement", body: ["These terms cover your use of ClientFlow, operated by [registered business name and address]. If you use it for a business, you confirm that you may accept them on its behalf."] },
    { title: "Your account", body: ["Give accurate details, keep your password to yourself and tell us if you think someone else has used your account. You are responsible for the people you invite and the roles you give them."] },
    { title: "Early access", body: ["ClientFlow is free during early access. Features may change. Proposed plan prices are not an offer, and we will not charge you unless you choose a paid plan."] },
    { title: "Your records", body: ["What you enter belongs to you. You allow us to store and process it to provide the service. You are responsible for its accuracy and for having the right to enter it, including your customers’ details."] },
    { title: "Fair use", body: ["Do not use ClientFlow to break the law, issue false invoices, send spam, upload harmful files, reach other people’s data or disrupt the service."] },
    { title: "Payments from your customers", body: ["Online payments are processed by Flutterwave under its own terms and fees. The sale is between you and your customer. You handle refunds, disputes, delivery and any tax on it. We do not hold your money."] },
    { title: "Not professional advice", body: ["Reports are built from what you record. They are not audited accounts, and ClientFlow does not give tax, legal or accounting advice."] },
    { title: "Availability", body: ["We work to keep the service running and your data backed up, but cannot promise it will never be interrupted. Export the records you need to keep. [Service levels and backup commitments to be decided.]"] },
    { title: "Liability", body: ["[Limits of liability to be drafted by a lawyer. Nothing in these terms removes rights the law does not allow to be removed.]"] },
    { title: "Ending", body: ["You may stop using ClientFlow at any time. We may suspend accounts that break these terms, and will give notice where we reasonably can. [Data return and deletion period to be decided.]"] },
    { title: "Governing law", body: ["[Governing law and courts to be confirmed; expected to be the laws of the Federal Republic of Nigeria.] [Effective date to be added.]"] },
  ]} />;
}
