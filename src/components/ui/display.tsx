import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { statusLabel } from "@/lib/options";

export function Card({ title, description, action, children, className, flush }: { title?: ReactNode; description?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cn("rounded-xl border border-line bg-white shadow-card print:break-inside-avoid print:shadow-none", className)}>
      {title && (
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
          <div>
            <h2 className="text-sm font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={flush ? "" : cn("px-5 pb-5", !title && "pt-5")}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, description, children, back }: { title: ReactNode; description?: ReactNode; children?: ReactNode; back?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {back}
        <h1 className="text-xl font-semibold sm:text-2xl">{title}</h1>
        {description && <div className="mt-1 text-sm text-muted">{description}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2 print:hidden">{children}</div>}
    </header>
  );
}

export function EmptyState({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <Icon className="size-7 text-gray-400" strokeWidth={1.5} aria-hidden />
      <h3 className="mt-3 text-sm font-semibold">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

const tones = {
  gray: "bg-gray-100 text-gray-700", green: "bg-brand-50 text-brand-800", blue: "bg-blue-50 text-blue-800",
  amber: "bg-amber-50 text-amber-800", red: "bg-red-50 text-red-800",
};
export type Tone = keyof typeof tones;
export const Badge = ({ tone = "gray", children }: { tone?: Tone; children: ReactNode }) => (
  <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", tones[tone])}>{children}</span>
);
const statusTone: Record<string, Tone> = { draft: "gray", sent: "blue", partially_paid: "amber", paid: "green", overdue: "red", cancelled: "gray" };
export const StatusBadge = ({ status }: { status: string }) => <Badge tone={statusTone[status]}>{statusLabel(status)}</Badge>;

export const Skeleton = ({ className }: { className?: string }) => <div className={cn("animate-pulse rounded-lg bg-gray-200/70", className)} />;

export function Avatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  const letters = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "?";
  const style = cn("flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-xs font-semibold text-gray-600", className);
  // User uploads are already small; the image optimizer would add nothing here.
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" className={cn(style, "object-cover")} /> : <span className={style} aria-hidden>{letters}</span>;
}

export function Details({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className="divide-y divide-gray-100">
      {items.map(([label, value]) => (
        <div key={label} className="flex items-start justify-between gap-6 py-2.5 first:pt-0 last:pb-0">
          <dt className="shrink-0 text-[13px] text-muted">{label}</dt>
          <dd className="min-w-0 text-right text-sm break-words whitespace-pre-line">{value || <span className="text-gray-400">Not set</span>}</dd>
        </div>
      ))}
    </dl>
  );
}
