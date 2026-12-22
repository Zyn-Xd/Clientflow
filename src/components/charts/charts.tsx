"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import type { Metrics } from "@/types/domain";

// Categorical pair checked for colour-vision separation and 3:1 contrast on white.
const GREEN = "#059669", BLUE = "#2563eb";
type Bucket = Metrics["bucket"];
const label = (date: string, bucket: Bucket) => formatDate(date, bucket === "month" ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" });
const fullLabel = (date: string, bucket: Bucket) => bucket === "month" ? formatDate(date, { month: "long", year: "numeric" }) : bucket === "week" ? `Week of ${formatDate(date)}` : formatDate(date);

type TipProps = { active?: boolean; label?: string | number; payload?: readonly { name?: string | number; value?: unknown; color?: string }[]; currency: string; bucket: Bucket };
function Tip({ active, payload, label: date, currency, bucket }: TipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-[13px] shadow-pop">
      <p className="mb-1 text-muted">{fullLabel(String(date), bucket)}</p>
      {payload.map((p) => (
        <p key={String(p.name)} className="tabular flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: p.color }} />{p.name}<span className="ml-auto pl-4 font-medium">{formatMoney(Number(p.value), currency)}</span></p>
      ))}
    </div>
  );
}

const tick = { fontSize: 12, fill: "#6b7280" };
const axes = (bucket: Bucket, currency: string) => [
  <CartesianGrid key="g" vertical={false} stroke="#f3f4f6" />,
  <XAxis key="x" dataKey="date" tickFormatter={(d: string) => label(d, bucket)} tick={tick} tickLine={false} axisLine={{ stroke: "#e5e7eb" }} minTickGap={28} tickMargin={8} />,
  <YAxis key="y" tickFormatter={(v: number) => formatMoney(v, currency, { compact: true })} tick={tick} tickLine={false} axisLine={false} width={58} tickCount={5} />,
];
const margin = { top: 8, right: 8, bottom: 0, left: 0 };

type Props = { data: Metrics["series"]; bucket: Bucket; currency: string };

export function RevenueChart({ data, bucket, currency }: Props) {
  return (
    <div className="h-64" role="img" aria-label="Revenue over time. The same figures are in the table below the chart.">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={margin}>
          <defs><linearGradient id="revenue" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={GREEN} stopOpacity={0.16} /><stop offset="100%" stopColor={GREEN} stopOpacity={0} /></linearGradient></defs>
          {axes(bucket, currency)}
          <Tooltip content={<Tip currency={currency} bucket={bucket} />} cursor={{ stroke: "#9ca3af", strokeDasharray: "3 3" }} />
          <Area name="Revenue" dataKey="revenue" type="monotone" stroke={GREEN} strokeWidth={2} fill="url(#revenue)" activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SalesChart({ data, bucket, currency }: Props) {
  return (
    <div>
      <ul className="mb-3 flex gap-5 text-[13px] text-gray-600">
        <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: BLUE }} />Invoiced</li>
        <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: GREEN }} />Collected</li>
      </ul>
      <div className="h-56" role="img" aria-label="Amount invoiced compared with amount collected. The same figures are in the table below the chart.">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={margin} barGap={2} barCategoryGap="28%">
            {axes(bucket, currency)}
            <Tooltip content={<Tip currency={currency} bucket={bucket} />} cursor={{ fill: "#f9fafb" }} />
            <Bar name="Invoiced" dataKey="invoiced" fill={BLUE} radius={[3, 3, 0, 0]} maxBarSize={18} isAnimationActive={false} />
            <Bar name="Collected" dataKey="revenue" fill={GREEN} radius={[3, 3, 0, 0]} maxBarSize={18} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
