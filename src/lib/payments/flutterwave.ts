import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { flutterwaveConfig } from "@/lib/env";
import { parseMoney, toDecimalString } from "@/lib/money";

/** Flutterwave v3 (hosted checkout, transaction verification, `verif-hash` webhooks). */
const API = () => process.env.FLUTTERWAVE_API_URL?.replace(/\/$/, "") || "https://api.flutterwave.com/v3";

async function call(path: string, init: RequestInit = {}) {
  const config = flutterwaveConfig();
  if (!config) throw new Error("Flutterwave is not configured");
  const response = await fetch(`${API()}${path}`, {
    ...init, cache: "no-store", signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${config.secretKey}`, "Content-Type": "application/json" },
  });
  if (!response.ok) throw new Error(`Flutterwave responded with ${response.status}`);
  return (await response.json()) as { status?: string; data?: Record<string, unknown> };
}

export async function createCheckout(input: {
  txRef: string; amount: number; currency: string; redirectUrl: string; customer: { email: string; name: string }; title: string; description: string; subaccount?: string | null;
}) {
  const body = await call("/payments", {
    method: "POST",
    body: JSON.stringify({
      tx_ref: input.txRef, amount: toDecimalString(input.amount, input.currency), currency: input.currency, redirect_url: input.redirectUrl,
      customer: input.customer, customizations: { title: input.title, description: input.description },
      ...(input.subaccount ? { subaccounts: [{ id: input.subaccount }] } : {}),
    }),
  });
  const link = String(body.data?.link ?? "");
  const url = URL.canParse(link) ? new URL(link) : null;
  const trusted = url && ((url.protocol === "https:" && /(^|\.)(flutterwave|dev-flutterwave)\.com$/.test(url.hostname)) || url.origin === new URL(API()).origin);
  if (body.status !== "success" || !trusted) throw new Error("Flutterwave did not return a checkout link");
  return link;
}

export type VerifiedTransaction = { id: string; txRef: string; successful: boolean; pending: boolean; amount: number | null; currency: string; reference: string };

/** The only source of truth for whether money moved. Redirects and webhook bodies just tell us which id to look up. */
export async function verifyTransaction(id: string): Promise<VerifiedTransaction> {
  if (!/^\d{1,20}$/.test(id)) throw new Error("Invalid transaction id");
  const { data } = await call(`/transactions/${id}/verify`);
  if (!data || String(data.id) !== id) throw new Error("Unexpected verification response");
  const currency = String(data.currency ?? "");
  return {
    id, currency, txRef: String(data.tx_ref ?? ""), successful: data.status === "successful", pending: data.status === "pending",
    amount: parseMoney(String(data.amount ?? ""), currency), reference: String(data.flw_ref ?? ""),
  };
}

/** Compares digests so that neither content nor length leaks through timing. */
export function isGenuineWebhook(header: string | null) {
  const expected = flutterwaveConfig()?.webhookHash;
  if (!expected || !header) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(header), digest(expected));
}
