"use client";
import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import { Check, Download, Link2, MessageCircle } from "lucide-react";
import { StatusBadge } from "@/components/ui/display";
import { cn } from "@/lib/utils";

const Row = ({ label, children }: { label: string; children: ReactNode }) => <div className="flex items-baseline justify-between gap-4 border-t border-line py-2.5 first:border-0"><dt className="text-muted">{label}</dt><dd className="text-right font-medium">{children}</dd></div>;
const Box = ({ label, children }: { label: string; children: ReactNode }) => <div><p className="text-[13px] text-muted">{label}</p><p className="mt-1 rounded-lg border border-line px-3 py-2 font-medium">{children}</p></div>;

const STEPS: { title: string; text: string; visual: ReactNode }[] = [
  {
    title: "Create your account", text: "Sign up with your name, email and a password, then open the link we email you.",
    visual: <div className="space-y-3"><Box label="Full name">Ada Dike</Box><Box label="Work email">ada@example.com</Box><Box label="Password">••••••••••••••••</Box><div className="grid grid-cols-4 gap-1">{[1, 2, 3, 4].map((n) => <span key={n} className="h-1 rounded-full bg-brand-700" />)}</div></div>,
  },
  {
    title: "Set up your workspace", text: "Give your business name, currency and timezone. A workspace keeps one business’s records together.",
    visual: <div className="space-y-3"><Box label="Business name">Creative Studio</Box><Box label="Country">Nigeria</Box><div className="grid grid-cols-2 gap-3"><Box label="Currency">NGN (₦)</Box><Box label="Timezone">Lagos</Box></div></div>,
  },
  {
    title: "Add a customer", text: "Save their contact details and notes once. Every invoice and payment then collects on their page.",
    visual: <><p className="text-lg font-semibold">Ngozi Eze</p><dl className="mt-3"><Row label="Email">ngozi@example.com</Row><Row label="Address">Lagos, Nigeria</Row><Row label="Notes">Prefers WhatsApp</Row></dl></>,
  },
  {
    title: "Send an invoice", text: "Add what you sold. ClientFlow works out the discount, tax and total, and you choose how to share it.",
    visual: <><div className="flex items-center justify-between"><p className="text-lg font-semibold">INV-0024</p><StatusBadge status="sent" /></div><dl className="mt-3"><Row label="Event coverage">₦525,000.00</Row><Row label="Tax (7.5%)">₦39,375.00</Row><Row label="Total"><span className="text-lg font-semibold">₦564,375.00</span></Row></dl><ul className="mt-2 flex flex-wrap gap-2">{([[Link2, "Link"], [MessageCircle, "WhatsApp"], [Download, "PDF"]] as const).map(([Icon, t]) => <li key={t} className="flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-1.5 text-[13px] font-medium text-brand-800"><Icon aria-hidden className="size-3.5" />{t}</li>)}</ul></>,
  },
  {
    title: "Record the payment and see where you stand", text: "The invoice, the customer’s balance, your dashboard and your reports all use that one record.",
    visual: <><p className="flex items-center gap-2 font-medium text-brand-800"><span className="grid size-6 place-items-center rounded-full bg-brand-700 text-white"><Check aria-hidden className="size-3.5" strokeWidth={3} /></span>₦225,750.00 received</p><dl className="mt-3"><Row label="Revenue">₦1,240,337.50</Row><Row label="Expenses">₦856,583.28</Row><Row label="Net income"><span className="text-lg font-semibold text-brand-800">₦383,754.22</span></Row></dl></>,
  },
];

const Visual = ({ step, className }: { step: number; className?: string }) => (
  <div className={cn("grid place-items-center overflow-hidden rounded-2xl bg-brand-950 p-5 sm:p-10", className)}>
    <m.div key={step} initial={{ y: 24, scale: 0.97 }} animate={{ y: 0, scale: 1 }} transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }} className="w-full max-w-sm rounded-xl bg-white p-5 text-ink shadow-[0_24px_60px_-16px_rgb(0_0_0/0.6)] sm:p-6">{STEPS[step].visual}</m.div>
  </div>
);

/** Five steps from sign-up to the first answer. An accordion on phones; the same buttons drive a side panel on wide screens. */
export function HowItWorks() {
  const [active, setActive] = useState(0);
  const opened = useRef<HTMLButtonElement | null>(null);
  // Closing a tall step above can push the new one off screen; bring its title back once the heights settle.
  const settle = () => { opened.current?.scrollIntoView({ block: "nearest" }); opened.current = null; };
  return (
    <div className="lg:grid lg:grid-cols-[6fr_7fr] lg:gap-14">
      <ol className="divide-y divide-line border-y border-line">
        {STEPS.map((s, i) => {
          const open = i === active;
          return (
            <li key={s.title}>
              <h3>
                <button type="button" aria-expanded={open} aria-controls={`step-${i}`} onClick={(e) => { if (!open) opened.current = e.currentTarget; setActive(i); }} className="flex w-full scroll-mt-20 items-center gap-4 py-4.5 text-left lg:py-5">
                  <span aria-hidden className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold transition-colors", open ? "bg-brand-700 text-white" : "bg-gray-100 text-gray-600")}>{i + 1}</span>
                  <span className={cn("text-lg font-semibold transition-colors", !open && "text-gray-600")}>{s.title}</span>
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {open && (
                  <m.div id={`step-${i}`} initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} onAnimationComplete={settle} transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }} className="overflow-hidden">
                    <p className="pb-5 text-base text-gray-600 lg:pl-12">{s.text}</p>
                    <Visual step={i} className="mb-6 lg:hidden" />
                  </m.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>
      <Visual step={active} className="hidden min-h-[30rem] lg:grid" />
    </div>
  );
}
