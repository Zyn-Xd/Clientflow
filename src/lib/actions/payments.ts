"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { dbFailure, fail, nullable, ok, workspaceAction } from "@/lib/action";
import { dispatchNotificationEmails } from "@/lib/email/notifications";
import { parseMoney } from "@/lib/money";
import { paymentSchema } from "@/lib/validations";
import type { PaymentMethod } from "@/types/domain";

export const recordPayment = async (input: unknown) =>
  workspaceAction("payments.write", paymentSchema, input, async (v, { supabase, workspace }) => {
    const amount = parseMoney(v.amount, workspace.currency);
    if (!amount) return fail("Check the highlighted fields.", { amount: `Not a valid ${workspace.currency} amount` });
    const { data, error } = await supabase.rpc("record_payment", {
      p_workspace: workspace.id, p_invoice: nullable(v.invoiceId || null), p_customer: nullable(v.customerId || null), p_amount: amount, p_method: v.method as PaymentMethod,
      p_reference: v.reference, p_paid_on: v.paidOn, p_notes: v.notes, p_idempotency_key: v.idempotencyKey,
    });
    if (error) return dbFailure(error);
    after(dispatchNotificationEmails);
    revalidatePath("/", "layout");
    return ok({ id: data, invoiceId: v.invoiceId || null });
  });

export const voidPayment = async (id: string, reason: string) =>
  workspaceAction("payments.write", z.object({ id: z.uuid(), reason: z.string().trim().max(300) }), { id, reason }, async (v, { supabase }) => {
    const { error } = await supabase.rpc("void_payment", { p_payment: v.id, p_reason: v.reason });
    if (error) return dbFailure(error);
    revalidatePath("/", "layout");
    return ok();
  });
