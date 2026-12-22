"use client";
import { domAnimation, LazyMotion, MotionConfig } from "framer-motion";
import * as m from "framer-motion/m";

/** A small settle as a preview scrolls into view. It only moves, never hides, so nothing depends on JavaScript. */
export function Rise({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation} strict>
        <m.div className={className} initial={{ y: 20 }} whileInView={{ y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}>{children}</m.div>
      </LazyMotion>
    </MotionConfig>
  );
}
