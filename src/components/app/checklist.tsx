"use client";
import { useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { dismissChecklist } from "@/lib/actions/workspace";
import { toast } from "@/components/ui/toast";

export function Checklist({ name, steps, canDismiss }: { name: string; canDismiss: boolean; steps: { label: string; hint: string; href: string; done: boolean }[] }) {
  const [pending, start] = useTransition();
  const done = steps.filter((s) => s.done).length;
  return (
    <section className={cn("mb-6 rounded-xl border border-line bg-white shadow-card", pending && "opacity-60")} aria-label="Getting started">
      <div className="flex items-start justify-between gap-4 p-5 pb-3">
        <div><h2 className="font-semibold">Welcome{name && `, ${name}`}. Let’s get your first invoice out.</h2><p className="mt-0.5 text-[13px] text-muted">{done} of {steps.length} done</p></div>
        {canDismiss && <button type="button" aria-label="Hide this checklist" className="-m-1.5 rounded-lg p-1.5 text-muted hover:bg-gray-100 hover:text-ink" onClick={() => start(async () => { const r = await dismissChecklist(); if (!r.ok) toast.error(r.error); })}><X className="size-4.5" /></button>}
      </div>
      <ol className="grid gap-px border-t border-line sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s) => (
          <li key={s.label}>
            <Link href={s.href} className="group flex h-full items-start gap-3 p-5 transition-colors hover:bg-gray-50">
              <span className={cn("mt-px flex size-5 shrink-0 items-center justify-center rounded-full border", s.done ? "border-brand-600 bg-brand-600 text-white" : "border-gray-300")}>{s.done && <Check className="size-3" strokeWidth={3} aria-label="Done" />}</span>
              <span className="flex-1"><span className={cn("block text-sm font-medium", s.done && "text-muted line-through")}>{s.label}</span><span className="mt-0.5 block text-[13px] text-muted">{s.hint}</span></span>
              {!s.done && <ArrowRight className="mt-0.5 size-4 text-gray-400 transition-transform group-hover:translate-x-0.5" aria-hidden />}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
