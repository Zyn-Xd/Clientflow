"use client";
import { useScroll, useTransform } from "framer-motion";
import * as m from "framer-motion/m";

/** Leans its content back like a screen on a desk, then stands it upright over the first stretch of scrolling. */
export function HeroStage({ children }: { children: React.ReactNode }) {
  const { scrollY } = useScroll();
  const rotateX = useTransform(scrollY, [0, 420], [16, 0]);
  const scale = useTransform(scrollY, [0, 420], [0.95, 1]);
  return (
    <div className="[perspective:1400px]">
      <m.div style={{ rotateX, scale }} className="relative origin-top motion-reduce:transform-none!">{children}</m.div>
    </div>
  );
}
