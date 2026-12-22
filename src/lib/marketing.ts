import type { Metadata } from "next";

export type Faq = { q: string; a: string };

export const pageMeta = (path: string, title: string, description: string): Metadata => ({ title, description, alternates: { canonical: path }, openGraph: { title, description, url: path, siteName: "ClientFlow", type: "website" } });

export const FAQS = {
  start: [
    { q: "Who is ClientFlow for?", a: "Small businesses, freelancers and agencies that sell on invoice and want customers, payments and expenses in one place. It is a record-keeping tool, not a full accounting package." },
    { q: "Does it cost anything?", a: "No. Everything is free during early access and we do not ask for a card. The paid plans on our pricing page are proposals, and you would have to choose one before paying anything." },
    { q: "Can I try it with sample data?", a: "Yes. After you sign up, you can open a demo workspace filled with made-up customers, invoices and expenses. It is labelled as a demo and kept apart from your real records." },
    { q: "Do I need to install anything?", a: "No. It runs in the browser on phones, tablets and computers." },
  ],
  invoices: [
    { q: "How do customers receive an invoice?", a: "Share a private link, for example on WhatsApp, download a PDF, or send it by email where email is switched on. Customers do not need an account to view it." },
    { q: "Can customers pay online?", a: "Online payment works through Flutterwave and has to be switched on for your installation and workspace. You can always record cash, transfer, POS and other payments yourself." },
    { q: "When is an invoice marked as paid?", a: "When you record a payment, or when Flutterwave confirms one directly to our server and the amount, currency and reference match. Returning from the payment page is never enough by itself." },
    { q: "Can I take part payments?", a: "Yes. The invoice shows what has been paid and what is left until the balance reaches zero." },
    { q: "Which currencies can I use?", a: "Each workspace uses one currency, chosen at setup. It is fixed once you record money, so your totals always add up." },
  ],
  data: [
    { q: "Who can see my business records?", a: "Only people you invite, and what they can do depends on their role. The database checks membership on every request, so one business cannot read another’s records." },
    { q: "Can I get my data out?", a: "Yes. Export customers, revenue, expenses and invoices as CSV files, or reports as PDFs." },
    { q: "Does ClientFlow file my taxes?", a: "No. You can add a tax rate to invoices and hand your reports to an accountant, but ClientFlow does not calculate tax returns or give tax advice." },
  ],
} satisfies Record<string, Faq[]>;
