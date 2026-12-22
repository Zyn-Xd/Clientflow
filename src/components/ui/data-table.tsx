import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonClass } from "./button";

export type Column<T> = {
  header: string;
  cell: (row: T) => ReactNode;
  align?: "right";
  sort?: string;
  /** Where the value goes in the stacked layout used on phones. Omit to hide it there. */
  mobile?: "title" | "subtitle" | "value" | "badge";
  className?: string;
};
type Params = Record<string, string | undefined>;

export function hrefWith(path: string, params: Params, changes: Params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...params, ...changes })) if (value) search.set(key, value);
  return search.size ? `${path}?${search}` : path;
}

/** A table from tablet size up; a tappable list on phones. */
export function DataTable<T extends { id: string }>({ rows, columns, href, sort, caption }: {
  rows: T[]; columns: Column<T>[]; href?: (row: T) => string; caption: string;
  sort?: { path: string; params: Params; key: string; ascending: boolean };
}) {
  const at = (slot: Column<T>["mobile"], row: T) => columns.filter((c) => c.mobile === slot).map((c) => <span key={c.header}>{c.cell(row)}</span>);
  return (
    <>
      <div className="hidden overflow-x-auto md:block print:block">
        <table className="w-full text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-y border-line bg-gray-50/70 text-left text-xs text-muted first:border-t-0">
              {columns.map((c) => {
                const active = sort && c.sort === sort.key;
                const Icon = active ? (sort.ascending ? ArrowUp : ArrowDown) : ChevronsUpDown;
                return (
                  <th key={c.header} scope="col" aria-sort={active ? (sort.ascending ? "ascending" : "descending") : undefined} className={cn("px-5 py-2.5 font-medium whitespace-nowrap", c.align === "right" && "text-right")}>
                    {sort && c.sort ? (
                      <Link className="inline-flex items-center gap-1 hover:text-ink" href={hrefWith(sort.path, sort.params, { sort: c.sort, dir: active && !sort.ascending ? "asc" : "desc", page: undefined })}>
                        {c.header}<Icon className="size-3" aria-hidden />
                      </Link>
                    ) : c.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row) => (
              <tr key={row.id} className="relative transition-colors hover:bg-gray-50">
                {columns.map((c, i) => (
                  <td key={c.header} className={cn("px-5 py-3 align-middle whitespace-nowrap", c.align === "right" && "tabular text-right whitespace-nowrap", c.className)}>
                    {/* the first cell's link stretches over the row, so the whole row is clickable but only one tab stop */}
                    {i === 0 && href ? <Link href={href(row)} className="font-medium after:absolute after:inset-0">{c.cell(row)}</Link> : c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-gray-100 border-t border-line md:hidden print:hidden">
        {rows.map((row) => {
          const body = (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{at("title", row)}</span>
                <span className="mt-0.5 flex flex-wrap gap-x-2 text-[13px] text-muted">{at("subtitle", row)}</span>
              </span>
              <span className="tabular flex shrink-0 flex-col items-end gap-1 text-right font-medium">{at("value", row)}{at("badge", row)}</span>
            </>
          );
          const style = "flex min-h-15 items-center gap-4 px-4 py-3";
          return <li key={row.id}>{href ? <Link href={href(row)} className={cn(style, "active:bg-gray-50")}>{body}</Link> : <div className={style}>{body}</div>}</li>;
        })}
      </ul>
    </>
  );
}

export const PAGE_SIZE = 20;
export const pageNumber = (value: string | undefined) => Math.min(Math.max(Number.parseInt(value ?? "1", 10) || 1, 1), 5000);

export function Pagination({ page, total, path, params }: { page: number; total: number; path: string; params: Params }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const first = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const link = (target: number, label: string, icon: ReactNode) => (
    <Link href={hrefWith(path, params, { page: target > 1 ? String(target) : undefined })} aria-label={label} aria-disabled={target < 1 || target > pages} tabIndex={target < 1 || target > pages ? -1 : undefined}
      className={buttonClass({ variant: "secondary", size: "sm" }, "px-2")}>{icon}</Link>
  );
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 text-[13px] text-muted print:hidden">
      <p className="tabular">{first}–{Math.min(page * PAGE_SIZE, total)} of {total}</p>
      {pages > 1 && <div className="flex items-center gap-2">{link(page - 1, "Previous page", <ChevronLeft />)}<span className="tabular">Page {page} of {pages}</span>{link(page + 1, "Next page", <ChevronRight />)}</div>}
    </nav>
  );
}
