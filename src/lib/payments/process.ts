import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTransaction } from "./flutterwave";

export type PaymentOutcome = "recorded" | "duplicate" | "mismatch" | "unknown_reference" | "failed" | "pending";

/**
 * Shared by the webhook and the return page, in whichever order they arrive. Verifies with Flutterwave,
 * then hands over to confirm_provider_payment(), which locks the invoice and records each transaction once.
 */
export async function processTransaction(transactionId: string, expectedTxRef?: string): Promise<PaymentOutcome> {
  const admin = createAdminClient();
  if (!admin) throw new Error("Service role key is missing");
  const transaction = await verifyTransaction(transactionId);
  if (expectedTxRef && transaction.txRef !== expectedTxRef) return "unknown_reference";
  if (!transaction.successful) {
    if (transaction.pending) return "pending";
    await admin.from("payment_attempts").update({ status: "failed", provider_transaction_id: transaction.id }).eq("tx_ref", transaction.txRef).eq("status", "initiated");
    return "failed";
  }
  const { data, error } = await admin.rpc("confirm_provider_payment", {
    p_tx_ref: transaction.txRef, p_provider: "flutterwave", p_transaction_id: transaction.id, p_amount: transaction.amount ?? 0, p_currency: transaction.currency, p_reference: transaction.reference,
  });
  if (error) throw new Error(`Could not record payment (${error.code})`);
  return data as PaymentOutcome;
}
