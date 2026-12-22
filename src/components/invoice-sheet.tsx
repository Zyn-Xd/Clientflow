import { Mark } from "@/components/brand";
import { StatusBadge } from "@/components/ui/display";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { publicUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";
import type { InvoiceDocument } from "@/types/domain";

/** The invoice as the customer sees it: in the app, on the share page, and printed. */
export function InvoiceSheet({ invoice: d }: { invoice: InvoiceDocument }) {
  const money = (n: number) => formatMoney(n, d.currency);
  const logo = publicUrl("branding", d.business.logo_path);
  const balance = d.status === "cancelled" ? 0 : Math.max(d.total - d.amount_paid, 0);
  const rows: [string, string, boolean?][] = [["Subtotal", money(d.subtotal)]];
  if (d.discount_amount > 0) rows.push(["Discount", `−${money(d.discount_amount)}`]);
  if (d.tax_rate > 0) rows.push([`Tax (${d.tax_rate}%)`, money(d.tax_amount)]);
  rows.push(["Total", money(d.total), true]);
  if (d.amount_paid > 0) rows.push(["Paid", `−${money(d.amount_paid)}`], ["Balance due", money(balance), true]);
  const contact = (lines: (string | null | undefined)[]) => lines.filter(Boolean).map((l) => <p key={l} className="whitespace-pre-line text-muted">{l}</p>);
  return (
    <article aria-label={`Invoice ${d.number}`} className="rounded-xl border border-line bg-white p-5 shadow-card sm:p-10 print:border-0 print:p-0 print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- workspace upload, already small */}
          {logo && <img src={logo} alt="" className="mb-3 max-h-14 max-w-44 object-contain" />}
          <p className="text-base font-semibold">{d.business.name}</p>
          <div className="text-[13px]">{contact([d.business.address, d.business.email, d.business.phone])}</div>
        </div>
        <div className="sm:text-right">
          <p className="text-2xl font-semibold tracking-tight">Invoice</p>
          <p className="tabular mt-1 text-muted">{d.number}</p>
          <div className="mt-2"><StatusBadge status={d.status} /></div>
        </div>
      </header>
      <div className="mt-8 grid gap-6 border-y border-line py-6 sm:grid-cols-[1fr_auto_auto] sm:gap-12">
        <div><p className="mb-1 text-[13px] text-muted">Billed to</p><p className="font-medium">{d.bill_to.name}</p><div className="text-[13px]">{contact([d.bill_to.company, d.bill_to.address, d.bill_to.email, d.bill_to.phone])}</div></div>
        <div><p className="mb-1 text-[13px] text-muted">Issued</p><p>{formatDate(d.issue_date)}</p></div>
        <div><p className="mb-1 text-[13px] text-muted">Due</p><p className={cn(d.status === "overdue" && "font-medium text-red-700")}>{formatDate(d.due_date)}</p></div>
      </div>
      <table className="mt-6 w-full text-sm">
        <caption className="sr-only">Line items</caption>
        <thead><tr className="border-b border-line text-left text-xs text-muted"><th scope="col" className="pb-2 font-medium">Description</th><th scope="col" className="hidden pb-2 text-right font-medium sm:table-cell print:table-cell">Quantity</th><th scope="col" className="hidden pb-2 pl-6 text-right font-medium sm:table-cell print:table-cell">Unit price</th><th scope="col" className="pb-2 pl-6 text-right font-medium">Amount</th></tr></thead>
        <tbody className="divide-y divide-gray-100">
          {d.items.map((item, i) => (
            <tr key={i} className="align-top">
              <td className="py-3 break-words whitespace-pre-line">{item.description}<span className="tabular mt-0.5 block text-[13px] text-muted sm:hidden print:hidden">{item.quantity} × {money(item.unit_price)}</span></td>
              <td className="tabular hidden py-3 text-right sm:table-cell print:table-cell">{item.quantity}</td>
              <td className="tabular hidden py-3 pl-6 text-right whitespace-nowrap sm:table-cell print:table-cell">{money(item.unit_price)}</td>
              <td className="tabular py-3 pl-6 text-right whitespace-nowrap">{money(item.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="ml-auto mt-4 w-full border-t border-line pt-4 sm:w-72">
        {rows.map(([label, value, strong]) => <div key={label} className={cn("tabular flex justify-between py-1", strong ? "text-base font-semibold" : "text-gray-600")}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      {(d.payment_instructions || d.notes) && (
        <div className="mt-8 grid gap-6 border-t border-line pt-6 text-[13px] sm:grid-cols-2">
          {d.payment_instructions && <div><p className="mb-1 font-medium">How to pay</p><p className="break-words whitespace-pre-line text-gray-600">{d.payment_instructions}</p></div>}
          {d.notes && <div><p className="mb-1 font-medium">Notes</p><p className="break-words whitespace-pre-line text-gray-600">{d.notes}</p></div>}
        </div>
      )}
      <footer className="mt-10 flex items-center justify-between gap-4 text-xs text-muted">
        <p>{d.footer}{d.business.is_demo && " Demo invoice: not a real bill."}</p>
        <p className="flex shrink-0 items-center gap-1.5"><Mark className="size-4" />Made with ClientFlow</p>
      </footer>
    </article>
  );
}
