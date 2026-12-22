import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import type { Database } from "@/types/database";

const url = process.env.TEST_SUPABASE_URL ?? "";
const anonKey = process.env.TEST_SUPABASE_ANON_KEY ?? "";
const serviceKey = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY ?? "";

if (!url || !anonKey || !serviceKey) throw new Error("Set TEST_SUPABASE_URL, TEST_SUPABASE_ANON_KEY and TEST_SUPABASE_SERVICE_ROLE_KEY (see README, Testing).");
// These tests create users and records, so they only ever run against a local stack.
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(url)) throw new Error("Integration tests refuse to run against a non-local Supabase project.");

const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const service = createClient<Database>(url, serviceKey, options);
export const anon = createClient<Database>(url, anonKey, options);

export async function createUser(label = "user") {
  const email = `${label}-${randomUUID()}@example.test`;
  const password = "correct-horse-battery";
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: label } });
  if (error) throw error;
  const db = createClient<Database>(url, anonKey, options);
  const signIn = await db.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, email, password, db };
}
export type TestUser = Awaited<ReturnType<typeof createUser>>;

export function must<T>(result: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (result.error) throw new Error(result.error.message);
  return result.data as NonNullable<T>;
}

export const createWorkspace = async (user: TestUser, name = "Test workspace") =>
  must(await user.db.rpc("create_workspace", { p_name: name, p_business_type: "Other", p_email: "", p_phone: "", p_country: "NG", p_currency: "NGN", p_timezone: "Africa/Lagos" }));

export async function addMember(owner: TestUser, workspace: string, role: "admin" | "manager" | "staff", label: string = role) {
  const user = await createUser(label);
  const hash = randomUUID();
  must(await owner.db.rpc("create_invitation", { p_workspace: workspace, p_email: user.email, p_role: role, p_token_hash: hash }));
  must(await user.db.rpc("accept_invitation", { p_token_hash: hash }));
  return user;
}

export const createCustomer = async (user: TestUser, workspace: string, name = "Ada") =>
  must(await user.db.from("customers").insert({ workspace_id: workspace, name }).select("id").single()).id;

export const lagosDay = (offset = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(Date.now() + offset * 86_400_000);

type Item = { description: string; quantity: string; unit_price: number };
type InvoiceOverrides = { invoice?: string | null; items?: Item[]; discountType?: "none" | "percent" | "fixed"; discountValue?: number; taxRate?: number; issue?: string; due?: string };

export const saveInvoice = (user: TestUser, workspace: string, customer: string, o: InvoiceOverrides = {}) =>
  user.db.rpc("save_invoice", {
    p_workspace: workspace, p_invoice: (o.invoice ?? null) as unknown as string, p_customer: customer,
    p_issue_date: o.issue ?? lagosDay(), p_due_date: o.due ?? lagosDay(14),
    p_discount_type: o.discountType ?? "none", p_discount_value: o.discountValue ?? 0, p_tax_rate: o.taxRate ?? 0,
    p_notes: "", p_payment_instructions: "", p_items: o.items ?? [{ description: "Work", quantity: "1", unit_price: 100_000 }],
  });

export async function sentInvoice(user: TestUser, workspace: string, customer: string, o: InvoiceOverrides = {}) {
  const id = must(await saveInvoice(user, workspace, customer, o));
  const { error } = await user.db.rpc("mark_invoice_sent", { p_invoice: id });
  if (error) throw error;
  return id;
}

export const pay = (user: TestUser, workspace: string, invoice: string | null, amount: number, key: string = randomUUID(), o: { customer?: string; date?: string } = {}) =>
  user.db.rpc("record_payment", {
    p_workspace: workspace, p_invoice: invoice as string, p_customer: (o.customer ?? null) as unknown as string, p_amount: amount,
    p_method: "bank_transfer", p_reference: "", p_paid_on: o.date ?? lagosDay(), p_notes: "", p_idempotency_key: key,
  });

export const getInvoice = async (user: TestUser, id: string) => must(await user.db.from("invoice_overview").select("*").eq("id", id).single());
