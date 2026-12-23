"use client";
import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import { ButtonLink } from "@/components/ui/button";

/** Keeps sign-up within thumb reach on phones, between the opening and the closing call to action. */
export function MobileCta() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const start = document.getElementById("opening"), end = document.getElementById("final-cta");
    if (!start || !end) return;
    let pastStart = false, atEnd = false;
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === start) pastStart = !e.isIntersecting;
        else atEnd = e.isIntersecting || e.boundingClientRect.top < 0;
      }
      setVisible(pastStart && !atEnd);
    });
    observer.observe(start);
    observer.observe(end);
    return () => observer.disconnect();
  }, []);
  return (
    <AnimatePresence>
      {visible && (
        <m.div initial={{ y: "110%" }} animate={{ y: 0 }} exit={{ y: "110%" }} transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:hidden">
          <ButtonLink href="/sign-up" size="lg" className="w-full">Get started for free</ButtonLink>
        </m.div>
      )}
    </AnimatePresence>
  );
}
