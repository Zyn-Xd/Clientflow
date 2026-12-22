"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Small popover of links and buttons. Closes on outside click, Escape, or choosing an item. */
export function Menu({ trigger, label, children, className, align = "right", up }: { trigger: ReactNode; label: string; children: ReactNode; className?: string; align?: "left" | "right"; up?: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  return (
    <div ref={root} className="relative">
      <button ref={button} type="button" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)} className={className}>{trigger}</button>
      {open && (
        <div onClick={(e) => {
          // A submit button must stay mounted, or the browser cancels its form.
          const item = (e.target as HTMLElement).closest("a,button");
          if (item && item.getAttribute("type") !== "submit") setOpen(false);
        }}
          className={cn("absolute z-40 min-w-56 rounded-xl border border-line bg-white p-1.5 shadow-pop", align === "right" ? "right-0" : "left-0", up ? "bottom-full mb-1.5" : "top-full mt-1.5")}>
          {children}
        </div>
      )}
    </div>
  );
}
export const menuItem = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-100 hover:text-ink [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted";
