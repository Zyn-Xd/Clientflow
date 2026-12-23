"use client";
import { useEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { useInView } from "framer-motion";
import { PhonePanel } from "@/components/marketing/phone";
import { Points } from "@/components/marketing/sections";
import { cn } from "@/lib/utils";

export type TourStep = { label: string; title: string; text: string; points: string[]; wide: StaticImageData; phone: StaticImageData; alt: string };

const frame = "overflow-hidden rounded-xl border border-gray-300/70 bg-canvas shadow-[0_24px_60px_-24px_rgb(17_24_39/0.3)]";

function Step({ step, active, onActive }: { step: TourStep; active: boolean; onActive: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-50% 0px -50% 0px" });
  useEffect(() => { if (inView) onActive(); }, [inView, onActive]);
  return (
    <div ref={ref} className={cn("flex min-h-[80vh] flex-col justify-center transition-opacity duration-500", !active && "opacity-40")}>
      <h2 className="text-4xl font-semibold tracking-tight">{step.title}</h2>
      <p className="mt-4 mb-6 text-lg text-gray-600">{step.text}</p>
      <Points items={step.points} />
    </div>
  );
}

/** Swipe between screens, or use the tabs. Native scrolling does the work, so it feels right under a thumb. */
function Swiper({ steps }: { steps: TourStep[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const slide = (i: number) => track.current?.children[i] as HTMLElement | undefined;
  const go = (i: number) => {
    const el = slide(i);
    if (el && track.current) track.current.scrollTo({ left: el.offsetLeft - track.current.offsetLeft - 20, behavior: "smooth" });
  };
  const sync = () => {
    const el = track.current, first = slide(0), second = slide(1);
    if (!el || !first || !second) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setActive(atEnd ? steps.length - 1 : Math.round(el.scrollLeft / (second.offsetLeft - first.offsetLeft)));
  };
  return (
    <div>
      <h2 className="text-3xl font-semibold tracking-tight">See it on the screen you carry</h2>
      <div className="mt-6 grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1">
        {steps.map((s, i) => <button key={s.label} type="button" aria-pressed={i === active} onClick={() => go(i)} className={cn("rounded-lg py-2.5 text-sm font-medium transition-colors", i === active ? "bg-white text-brand-800 shadow-card" : "text-gray-600")}>{s.label}</button>)}
      </div>
      <ul ref={track} onScroll={sync} className="no-scrollbar -mx-5 mt-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 sm:-mx-8 sm:scroll-px-8 sm:px-8">
        {steps.map((s) => (
          <li key={s.label} className="w-[86%] max-w-md shrink-0 snap-start">
            <PhonePanel src={s.phone} alt={s.alt} />
            <h3 className="mt-6 text-xl font-semibold tracking-tight">{s.title}</h3>
            <p className="mt-2 mb-4 text-base text-gray-600">{s.text}</p>
            <Points items={s.points} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** On wide screens one screenshot frame stays put and each step wipes its own screen in. */
export function Tour({ steps }: { steps: TourStep[] }) {
  const [active, setActive] = useState(0);
  const [activate] = useState(() => steps.map((_, i) => () => setActive(i)));
  return (
    <>
      <div className="lg:hidden"><Swiper steps={steps} /></div>
      <div className="hidden lg:grid lg:grid-cols-[5fr_8fr] lg:gap-14">
        <div>{steps.map((s, i) => <Step key={s.title} step={s} active={i === active} onActive={activate[i]} />)}</div>
        <div>
          <div className="sticky top-16 flex h-[calc(100dvh-4rem)] flex-col justify-center">
            <div className={cn(frame, "relative aspect-[25/19]")}>
              {steps.map((s, i) => (
                <div key={s.title} className="absolute inset-0 transition-[clip-path] duration-700 ease-[cubic-bezier(0.65,0,0.2,1)]" style={{ clipPath: i <= active ? "inset(0 0 0 0)" : "inset(100% 0 0 0)" }}>
                  <Image src={s.wide} alt={s.alt} fill sizes="720px" className="object-cover object-top" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
