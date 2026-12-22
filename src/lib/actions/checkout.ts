"use server";
import { randomUUID } from "node:crypto";
import { redirect, unstable_rethrow } from "next/navigation";
import { fail, UserError, validated, type ActionResult } from "@/lib/action";
import { appUrl, flutterwaveConfig } from "@/lib/env";
import { balanceOf, getSharedInvoice } from "@/lib/invoice-document";
import { createCheckout } from "@/lib/payments/flutterwave";
import { rateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailSchema } from "@/lib/validations";

/** Used by someone with the share link, so there is no session: the token identifies the invoice. */
export async function startCheckout(token: string, input: unknown): Promise<ActionResult> {
  try {
    return await validated(emailSchema, input, async ({ email }) => {
      const config = flutterwaveConfig(), admin = createAdminClient();
      const invoice = await getSharedInvoice(String(token));
      if (!config || !admin || !invoice || invoice.business.is_demo) return fail("Online payment is not available for this invoice.");
      await rateLimit("checkout");
      const { data: record } = await admin.from("invoices").select("id, workspace_id, workspace:workspaces(settings:workspace_settings(flutterwave_subaccount_id))").eq("public_token", token).single();
      if (!record) return fail("Online payment is not available for this invoice.");
      const subaccount = record.workspace?.settings?.flutterwave_subaccount_id;
      // In live mode money must settle to the business that issued the invoice, never to the platform by default.
      if (config.mode === "live" && !subaccount) return fail("Online payment is not available for this invoice.");
      const amount = balanceOf(invoice);
      if (amount <= 0) return fail("This invoice has nothing left to pay.");
      const txRef = `cf_${randomUUID()}`;
      const { error } = await admin.from("payment_attempts").insert({ workspace_id: record.workspace_id, invoice_id: record.id, tx_ref: txRef, amount, currency: invoice.currency });
      if (error) throw new Error(error.code);
      const link = await createCheckout({
        txRef, amount, currency: invoice.currency, redirectUrl: `${appUrl()}/i/${token}/pay`, customer: { email, name: invoice.bill_to.name },
        title: invoice.business.name, description: `Invoice ${invoice.number}`, subaccount,
      });
      redirect(link);
    });
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof UserError) return fail(error.message);
    console.error("[checkout]", error instanceof Error ? error.message : "failed");
    return fail("We could not open the payment page. You have not been charged. Please try again.");
  }
}
