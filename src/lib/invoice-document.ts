import "server-only";
import { createClient, type Supabase } from "@/lib/supabase/server";
import { isUuid } from "@/lib/utils";
import type { BillTo, InvoiceDocument, InvoiceRow, Workspace } from "@/types/domain";

export async function getInvoiceDocument(supabase: Supabase, workspace: Workspace, id: string) {
  if (!isUuid(id)) return null;
  const [overview, record, items] = await Promise.all([
    supabase.from("invoice_overview").select("*").eq("id", id).eq("workspace_id", workspace.id).maybeSingle(),
    supabase.from("invoices").select("*").eq("id", id).eq("workspace_id", workspace.id).maybeSingle(),
    supabase.from("invoice_items").select("description, quantity, unit_price, amount").eq("invoice_id", id).order("position"),
  ]);
  if (overview.error || record.error || items.error) throw new Error("Could not load this invoice.");
  if (!overview.data || !record.data) return null;
  const row = overview.data as InvoiceRow, invoice = record.data;
  const document: InvoiceDocument = {
    number: invoice.number, status: row.status, currency: invoice.currency, issue_date: invoice.issue_date, due_date: invoice.due_date, bill_to: invoice.bill_to as BillTo,
    subtotal: invoice.subtotal, discount_amount: invoice.discount_amount, tax_rate: invoice.tax_rate, tax_amount: invoice.tax_amount, total: invoice.total, amount_paid: invoice.amount_paid,
    notes: invoice.notes, payment_instructions: invoice.payment_instructions, footer: invoice.footer, items: items.data,
    business: { name: workspace.name, email: workspace.email, phone: workspace.phone, address: workspace.address, logo_path: workspace.logo_path, is_demo: workspace.is_demo },
  };
  return { document, invoice, row };
}

/** What someone holding the share link may see. The database function never returns drafts. */
export async function getSharedInvoice(token: string) {
  if (!/^[0-9a-f]{48}$/.test(token)) return null;
  const { data, error } = await (await createClient()).rpc("get_public_invoice", { p_token: token });
  if (error) throw new Error("Could not load this invoice.");
  return data as unknown as (InvoiceDocument & { has_subaccount: boolean }) | null;
}

export const balanceOf = (d: InvoiceDocument) => (d.status === "cancelled" ? 0 : Math.max(d.total - d.amount_paid, 0));
