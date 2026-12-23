"use client";
import { domAnimation, LazyMotion, MotionConfig } from "framer-motion";

/** Loads the small animation bundle once for the page and respects the visitor's reduced-motion setting. */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user"><LazyMotion features={domAnimation} strict>{children}</LazyMotion></MotionConfig>;
}
