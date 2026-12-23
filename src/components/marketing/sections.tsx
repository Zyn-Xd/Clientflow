import { Check, ChevronDown } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import type { Faq } from "@/lib/marketing";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

export const Container = ({ className, ...props }: React.ComponentProps<"div">) => <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-8", className)} {...props} />;

export const Lede = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <Container className="pt-14 pb-10 sm:pt-20 sm:pb-14"><h1 className="max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight sm:text-5xl">{title}</h1>{children && <p className="mt-5 max-w-2xl text-lg text-gray-600">{children}</p>}</Container>
);

export const Points = ({ items }: { items: readonly string[] }) => (
  <ul className="space-y-3">{items.map((i) => <li key={i} className="flex gap-3 text-base text-gray-700"><Check aria-hidden className="mt-1 size-4 shrink-0 text-brand-700" />{i}</li>)}</ul>
);

export function Plans() {
  return (
    <div>
      <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 sm:-mx-8 sm:scroll-px-8 sm:gap-4 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
        {PLANS.map((p) => (
          <section key={p.name} aria-label={`${p.name} plan`} className={cn("flex w-[82%] max-w-sm shrink-0 snap-start flex-col rounded-xl border bg-white p-6 lg:w-auto lg:max-w-none", p.available ? "border-brand-700" : "border-line")}>
            <div className="flex items-center justify-between"><h3 className="text-lg font-semibold">{p.name}</h3><span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", p.available ? "bg-brand-50 text-brand-800" : "bg-gray-100 text-gray-600")}>{p.available ? "Available now" : "Planned"}</span></div>
            <p className="mt-1 text-sm text-gray-600">{p.audience}</p>
            <p className="mt-6"><span className="text-3xl font-semibold tracking-tight">{p.price}</span> <span className="text-sm text-muted">{p.period}</span></p>
            <ul className="mt-6 flex-1 space-y-2.5">{p.features.map((f) => <li key={f} className="flex gap-2.5 text-sm text-gray-700"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-700" />{f}</li>)}</ul>
            {p.available ? <ButtonLink href="/sign-up" className="mt-8">Get started for free</ButtonLink> : <p className="mt-8 border-t border-line pt-4 text-sm text-muted">Not on sale yet</p>}
          </section>
        ))}
      </div>
      <p className="mt-6 max-w-2xl text-sm text-gray-600">Starter and Business prices are proposals and may change before launch. You will not be charged, or moved to a paid plan, without choosing one. Flutterwave charges its own fees on online payments.</p>
    </div>
  );
}

export const FaqList = ({ items }: { items: readonly Faq[] }) => (
  <div className="divide-y divide-line border-y border-line">
    {items.map((f) => (
      <details key={f.q} className="group">
        <summary className="flex list-none items-center justify-between gap-4 py-5 text-base font-medium [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown aria-hidden className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" /></summary>
        <p className="max-w-2xl pb-6 text-base text-gray-600">{f.a}</p>
      </details>
    ))}
  </div>
);

export const FinalCta = () => (
  <section id="final-cta" className="bg-brand-800 text-white">
    <Container className="flex flex-col gap-8 py-16 text-center sm:py-20 sm:text-left md:flex-row md:items-center md:justify-between">
      <div><h2 className="text-3xl font-semibold tracking-tight">Put your next invoice in ClientFlow</h2><p className="mt-3 max-w-xl text-base text-brand-100">Set up your workspace and create it from your phone or computer.</p></div>
      <div className="flex shrink-0 flex-col gap-3 sm:flex-row"><ButtonLink href="/sign-up" size="lg" variant="secondary" className="border-white text-brand-800">Get started for free</ButtonLink><ButtonLink href="/contact" size="lg" variant="ghost" className="border border-white/30 text-white hover:bg-white/10 hover:text-white">Talk to us</ButtonLink></div>
    </Container>
  </section>
);
