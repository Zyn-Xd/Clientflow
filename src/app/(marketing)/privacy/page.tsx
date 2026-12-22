import { LegalPage } from "@/components/marketing/legal";
import { pageMeta } from "@/lib/marketing";

// Kept out of search results until the draft has been reviewed.
export const metadata = { ...pageMeta("/privacy", "Privacy policy (draft)", "Draft privacy policy for ClientFlow."), robots: { index: false } };

export default function PrivacyPage() {
  return <LegalPage title="Privacy policy" sections={[
    { title: "Who we are", body: ["ClientFlow is operated by [registered business name, registration number and address]. For privacy questions, contact [privacy contact email]."] },
    { title: "What we hold about you", body: ["Your name, email address and, if you add one, a profile picture. Your password is stored by our authentication provider in hashed form; we never see it.", "If you write to us through the contact form, we keep your name, email address and message.", "To slow down abuse we keep a hashed form of the network address used for sign-in and similar requests, with a counter."] },
    { title: "What you put into a workspace", body: ["Business details, customers, invoices, payments, expenses and receipts. You decide what to enter and who to invite. For the personal data of your customers, you are responsible for having a lawful reason to hold it, and we process it on your behalf.", "We do not receive or store card numbers. Online payments happen on Flutterwave’s page; we keep the transaction reference, amount, currency and result."] },
    { title: "Why we use it", body: ["To provide the service, keep accounts secure, send messages you asked for, such as invoices and notifications, and answer you. We do not sell personal data and there is no advertising in ClientFlow. [Legal bases to be confirmed under the Nigeria Data Protection Act and any other law that applies.]"] },
    { title: "Who else handles it", body: ["Supabase (database, sign-in and file storage), Vercel (hosting), Resend (email, where switched on) and Flutterwave (online payments, where switched on). Each only receives what its job needs. [Hosting regions and international transfer terms to be confirmed.]"] },
    { title: "Who can open shared links", body: ["Anyone with the private link to an invoice can view that invoice. Business logos and profile pictures are stored at public addresses that are hard to guess. Receipts can only be opened by signed-in members with access to expenses."] },
    { title: "Cookies", body: ["We use only the cookies the service needs: to keep you signed in, remember your current workspace and menu size, and protect password resets. There are no advertising or analytics cookies."] },
    { title: "How long we keep it", body: ["[Retention periods to be decided for account data, workspace records, contact messages and backups.] Financial records are archived or voided rather than erased, so that history stays accurate."] },
    { title: "Your rights", body: ["Depending on where you live, you may ask to see, correct, export or delete your personal data, or object to how it is used. Contact [privacy contact email]. You may also complain to your data protection authority, which in Nigeria is the Nigeria Data Protection Commission."] },
    { title: "Changes", body: ["We will post changes here and tell account holders about important ones before they take effect. [Effective date to be added.]"] },
  ]} />;
}
