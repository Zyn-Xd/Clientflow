"use client";
import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CircleAlert, CircleCheck, X } from "lucide-react";

type Toast = { id: number; tone: "success" | "error"; message: string };
let toasts: Toast[] = [];
let nextId = 1;
const EMPTY: Toast[] = [];
const listeners = new Set<() => void>();
const set = (value: Toast[]) => { toasts = value; listeners.forEach((l) => l()); };
const dismiss = (id: number) => set(toasts.filter((t) => t.id !== id));
const push = (tone: Toast["tone"], message: string) => {
  const id = nextId++;
  set([...toasts.slice(-2), { id, tone, message }]);
  setTimeout(() => dismiss(id), tone === "error" ? 8000 : 4500);
};
export const toast = { success: (message: string) => push("success", message), error: (message: string) => push("error", message) };

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export function Toaster() {
  const items = useSyncExternalStore(subscribe, () => toasts, () => EMPTY);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end print:hidden">
      <AnimatePresence>
        {items.map((item) => (
          <motion.div key={item.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.18 }}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-white p-3.5 text-sm shadow-pop">
            {item.tone === "success" ? <CircleCheck className="mt-px size-4.5 shrink-0 text-brand-600" aria-hidden /> : <CircleAlert className="mt-px size-4.5 shrink-0 text-red-600" aria-hidden />}
            <p className="flex-1">{item.message}</p>
            <button type="button" onClick={() => dismiss(item.id)} aria-label="Dismiss" className="-m-1 rounded p-1 text-muted hover:text-ink"><X className="size-4" /></button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
