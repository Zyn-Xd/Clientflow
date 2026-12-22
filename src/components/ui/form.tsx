"use client";
import { useId, type ComponentProps, type ReactElement, cloneElement } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const control = "block w-full rounded-lg border border-gray-300 bg-white px-3 text-base text-ink shadow-card transition-colors placeholder:text-gray-400 hover:border-gray-400 focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/25 disabled:bg-gray-50 disabled:text-muted aria-invalid:border-red-500 aria-invalid:focus:outline-red-500/25 sm:text-sm";

export const Input = ({ className, ...props }: ComponentProps<"input">) => <input className={cn(control, "h-10", className)} {...props} />;
export const Textarea = ({ className, ...props }: ComponentProps<"textarea">) => <textarea rows={3} className={cn(control, "py-2", className)} {...props} />;
export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <span className={cn("relative block", className)}>
      <select className={cn(control, "h-10 appearance-none pr-9")} {...props}>{children}</select>
      <ChevronDown className="pointer-events-none absolute top-3 right-3 size-4 text-muted" aria-hidden />
    </span>
  );
}

type ControlProps = { id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string };

/** Label, hint and error, wired to the control for assistive technology. */
export function Field({ label, error, hint, optional, className, children, hideLabel }: {
  label: string; error?: string; hint?: string; optional?: boolean; className?: string; hideLabel?: boolean; children: ReactElement<ControlProps>;
}) {
  const id = useId();
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1.5 block text-[13px] font-medium text-gray-700"}>
        {label} {optional && <span className="font-normal text-muted">(optional)</span>}
      </label>
      {cloneElement(children, { id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-[13px] text-red-700">{error}</p>}
    </div>
  );
}

export function FormError({ children }: { children?: string | null }) {
  return children ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-800">{children}</p> : null;
}
