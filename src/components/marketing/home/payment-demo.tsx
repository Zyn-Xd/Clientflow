"use client";
import { useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/display";
import { formatMoney } from "@/lib/money";
import { methodLabel } from "@/lib/options";
import { cn } from "@/lib/utils";

// The same sample invoice and totals as the screenshots, in kobo.
const TOTAL = 56_437_500;
const FIRST = { id: 0, amount: 22_575_000, method: "bank_transfer" };
const PART = 10_000_000;
const REVENUE = 124_033_750;
const OUTSTANDING = 114_487_500;
const UNPAID = 4;
const METHODS = ["bank_transfer", "cash", "pos"];

const money = (minor: number) => formatMoney(minor, "NGN");

/** Counts to its new value. Screen readers get the result from the live region instead. */
function Counting({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  const [initial] = useState(() => money(value));
  const still = useReducedMotion();
  useEffect(() => {
    const controls = animate(shown.current, value, {
      duration: still ? 0 : 0.7, ease: [0.2, 0.7, 0.2, 1],
      onUpdate: (v) => { shown.current = v; if (ref.current) ref.current.textContent = money(Math.round(v)); },
    });
    return () => controls.stop();
  }, [value, still]);
  return <span ref={ref} className={cn("tabular", className)}>{initial}</span>;
}

export function PaymentDemo() {
  const [payments, setPayments] = useState([FIRST]);
  const [method, setMethod] = useState(METHODS[0]);
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);
  const balance = TOTAL - paid, added = paid - FIRST.amount;
  const settled = balance === 0;
  const record = (amount: number) => setPayments([...payments, { id: payments.length, amount, method }]);

  return (
    <div className="grid gap-3 sm:gap-5 lg:grid-cols-[7fr_5fr]">
      <div className="rounded-2xl border border-line bg-white p-5 shadow-pop sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div><h3 className="text-xl font-semibold">INV-0024</h3><p className="mt-0.5 text-muted">Ngozi Eze, event coverage</p></div>
          <m.span key={settled ? "paid" : "part"} initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 16 }}><StatusBadge status={settled ? "paid" : "partially_paid"} /></m.span>
        </div>
        <p className="mt-5 text-muted sm:mt-8">Balance due</p>
        <Counting value={balance} className="block text-4xl font-semibold tracking-tight sm:text-5xl" />
        <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-gray-100" aria-hidden>
          <m.div className="h-full origin-left rounded-full bg-brand-600" initial={false} animate={{ scaleX: paid / TOTAL }} transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }} />
        </div>
        <p className="mt-2 text-[13px] text-muted">{money(paid)} paid of {money(TOTAL)}</p>
        <h4 className="mt-7 hidden border-t border-line pt-5 text-sm font-semibold sm:block">Payments received</h4>
        <ul className="mt-1 hidden min-h-44 sm:block">
          <AnimatePresence initial={false}>
            {payments.map((p) => (
              <m.li key={p.id} initial={{ opacity: 0, x: 32, backgroundColor: "#d1fae5" }} animate={{ opacity: 1, x: 0, backgroundColor: "#d1fae500" }} transition={{ duration: 0.45, backgroundColor: { duration: 1.6 } }} className="flex justify-between gap-4 rounded-md px-2 py-2.5">
                <span className="text-gray-600">{methodLabel(p.method)}</span><span className="tabular font-medium">{money(p.amount)}</span>
              </m.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>

      <div className="flex flex-col gap-3 sm:gap-5">
        <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <fieldset disabled={settled}>
            <legend className="text-sm font-semibold">How did they pay?</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {METHODS.map((v) => (
                <label key={v} className="cursor-pointer rounded-lg border border-gray-300 px-3.5 py-2.5 font-medium transition-colors hover:border-gray-400 has-checked:border-brand-700 has-checked:bg-brand-50 has-checked:text-brand-800 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600">
                  <input type="radio" name="demo-method" value={v} checked={method === v} onChange={() => setMethod(v)} className="sr-only" />{methodLabel(v)}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-5 grid gap-2.5">
            {settled
              ? <Button size="lg" variant="secondary" onClick={() => setPayments([FIRST])}><RotateCcw aria-hidden />Start again</Button>
              : <>
                  <Button size="lg" onClick={() => record(balance)}>Record the full balance</Button>
                  <Button size="lg" variant="secondary" disabled={balance <= PART} onClick={() => record(PART)}>Record ₦100,000</Button>
                </>}
          </div>
          <p className="mt-3 text-[13px] text-muted">Try it here. Nothing is saved.</p>
        </div>
        <dl className="grid flex-1 grid-cols-2 content-center gap-4 rounded-2xl bg-brand-800 p-5 text-white sm:grid-cols-1 sm:gap-5 sm:p-6">
          <div><dt className="text-[13px] text-brand-100 sm:text-sm">Total revenue</dt><dd className="mt-0.5 text-base font-semibold sm:text-2xl"><Counting value={REVENUE + added} /></dd></div>
          <div className="border-l border-white/15 pl-4 sm:border-t sm:border-l-0 sm:pt-5 sm:pl-0"><dt className="text-[13px] text-brand-100 sm:text-sm">Outstanding invoices</dt><dd className="mt-0.5"><Counting value={OUTSTANDING - added} className="text-base font-semibold sm:text-2xl" /><span className="mt-0.5 block text-[13px] text-brand-100">{settled ? UNPAID - 1 : UNPAID} unpaid</span></dd></div>
        </dl>
      </div>
      <p role="status" className="sr-only">{added > 0 && (settled ? "Payment recorded. The invoice is paid in full." : `Payment recorded. Balance due is ${money(balance)}.`)}</p>
    </div>
  );
}
