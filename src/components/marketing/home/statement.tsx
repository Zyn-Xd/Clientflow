"use client";
import { useRef } from "react";
import { useScroll, useTransform, type MotionValue } from "framer-motion";
import * as m from "framer-motion/m";

function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const color = useTransform(progress, range, ["#9ca3af", "#111827"]);
  return <m.span style={{ color }} className="motion-reduce:text-ink!">{children} </m.span>;
}

/** Large text that darkens word by word as it is scrolled through. */
export function Statement({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] });
  const words = text.split(" ");
  return <p ref={ref} className={className}>{words.map((w, i) => <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>{w}</Word>)}</p>;
}
