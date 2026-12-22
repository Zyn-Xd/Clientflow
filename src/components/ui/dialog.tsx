"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./button";
import { FormError } from "./form";
import type { ActionResult } from "@/lib/action";

/** Native modal dialog: the browser handles focus trapping, Escape and inert background. */
export function Dialog({ open, onClose, title, description, children }: { open: boolean; onClose: () => void; title: string; description?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby={id} onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto max-h-[88dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl bg-white p-0 text-ink shadow-pop">
      {open && (
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 id={id} className="text-base font-semibold">{title}</h2>
              {description && <div className="mt-1 text-sm text-muted">{description}</div>}
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="-m-1.5 rounded-lg p-1.5 text-muted hover:bg-gray-100 hover:text-ink"><X className="size-4.5" /></button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** A button that asks before running a server action. */
export function ConfirmButton({ trigger, title, description, confirmLabel, danger = true, action, onSuccess, children, ...button }: {
  trigger: ReactNode; title: string; description: ReactNode; confirmLabel: string; danger?: boolean;
  action: () => Promise<ActionResult<unknown>>; onSuccess?: () => void; children?: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md" | "icon"; className?: string; "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  async function run() {
    setPending(true);
    setError(null);
    try {
      const result = await action();
      if (result && !result.ok) return setError(result.error);
      setOpen(false);
      onSuccess?.();
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <Button variant="secondary" {...button} onClick={() => { setError(null); setOpen(true); }}>{trigger}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={title} description={description}>
        <div className="space-y-4">
          {children}
          <FormError>{error}</FormError>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Keep as is</Button>
            <Button variant={danger ? "danger" : "primary"} loading={pending} onClick={run}>{confirmLabel}</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
