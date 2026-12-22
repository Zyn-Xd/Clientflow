"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbFailure, fail, nullable, ok, workspaceAction } from "@/lib/action";
import { appUrl } from "@/lib/env";
import { formatDate } from "@/lib/dates";
import { sendEmail } from "@/lib/email/send";
import { renderEmail } from "@/lib/email/templates";
import { balanceOf, getInvoiceDocument } from "@/lib/invoice-document";
import { formatMoney, parseMoney } from "@/lib/money";
import { renderInvoicePdf } from "@/lib/pdf/invoice";
import { rateLimit } from "@/lib/rate-limit";
import { invoiceSchema } from "@/lib/validations";

const id = z.uuid();
const refresh = () => revalidatePath("/", "layout");

export const saveInvoice = async (invoiceId: string | null, input: unknown) =>
  workspaceAction("invoices.write", invoiceSchema, input, async (v, { supabase, workspace }) => {
    const fieldErrors: Record<string, string> = {};
    const money = (value: string, field: string) => {
      const minor = parseMoney(value, workspace.currency);
      if (minor === null) fieldErrors[field] = `Not a valid ${workspace.currency} amount`;
      return minor ?? 0;
    };
    // Only quantities and prices are sent on; the database computes every total.
    const items = v.items.map((item, i) => ({ description: item.description, quantity: item.quantity, unit_price: money(item.unitPrice, `items.${i}.unitPrice`) }));
    const discount = v.discountType === "fixed" ? money(v.discountValue, "discountValue") : v.discountType === "percent" ? Number(v.discountValue) : 0;
    if (Object.keys(fieldErrors).length) return fail("Check the highlighted fields.", fieldErrors);
    const { data, error } = await supabase.rpc("save_invoice", {
      p_workspace: workspace.id, p_invoice: nullable(invoiceId), p_customer: v.customerId, p_issue_date: v.issueDate, p_due_date: v.dueDate,
      p_discount_type: v.discountType, p_discount_value: discount, p_tax_rate: Number(v.taxRate), p_notes: v.notes, p_payment_instructions: v.paymentInstructions, p_items: items,
    });
    if (error) return dbFailure(error);
    refresh();
    return ok({ id: data });
  });

export const markInvoiceSent = async (invoiceId: string) =>
  workspaceAction("invoices.write", id, invoiceId, async (p_invoice, { supabase }) => {
    const { error } = await supabase.rpc("mark_invoice_sent", { p_invoice });
    if (error) return dbFailure(error);
    refresh();
    return ok();
  });

export const cancelInvoice = async (invoiceId: string) =>
  workspaceAction("invoices.cancel", id, invoiceId, async (p_invoice, { supabase }) => {
    const { error } = await supabase.rpc("cancel_invoice", { p_invoice });
    if (error) return dbFailure(error);
    refresh();
    return ok();
  });

export const emailInvoice = async (invoiceId: string) =>
  workspaceAction("invoices.write", id, invoiceId, async (value, { supabase, workspace }) => {
    const found = await getInvoiceDocument(supabase, workspace, value);
    if (!found) return fail("Invoice not found.");
    const { document: d, invoice } = found;
    if (workspace.is_demo) return fail("Demo invoices cannot be emailed.");
    if (d.status === "cancelled") return fail("This invoice was cancelled.");
    if (d.total === 0) return fail("Add at least one item with a price before sending.");
    if (!d.bill_to.email) return fail("This customer has no email address. Add one, then edit the invoice to pick it up.");
    await rateLimit("invoice-email", workspace.id);
    const amount = formatMoney(balanceOf(d) || d.total, d.currency);
    const outcome = await sendEmail({
      to: d.bill_to.email, fromName: workspace.name, replyTo: workspace.email, subject: `Invoice ${d.number} from ${workspace.name}`,
      ...renderEmail({
        heading: `Invoice ${d.number}`,
        paragraphs: [`Hello ${d.bill_to.name},`, `${workspace.name} has sent you an invoice for ${amount}, due ${formatDate(d.due_date)}. A PDF copy is attached.`],
        button: { label: "View invoice", url: `${appUrl()}/i/${invoice.public_token}` },
        footer: `Sent by ${workspace.name} using ClientFlow. If you were not expecting this, contact them before paying.`,
      }),
      attachments: [{ filename: `${d.number.replace(/[^\w.-]+/g, "-")}.pdf`, content: await renderInvoicePdf(d) }],
    });
    if (outcome === "not_configured") return fail("Email is not set up on this installation yet. Share the link or PDF instead, then mark the invoice as sent.");
    if (outcome === "failed") return fail("The email could not be sent. Please try again in a moment.");
    const { error } = await supabase.rpc("mark_invoice_sent", { p_invoice: value, p_via: "email" });
    if (error) return dbFailure(error);
    refresh();
    return ok();
  });
