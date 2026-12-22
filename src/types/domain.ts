import type { Database, Tables } from "./database";

/** Postgres reports view columns as nullable; these are the ones that really can be null. */
type Row<V extends keyof Database["public"]["Views"], Nullable extends string = never> = {
  [K in keyof Database["public"]["Views"][V]["Row"]]: K extends Nullable ? Database["public"]["Views"][V]["Row"][K] : NonNullable<Database["public"]["Views"][V]["Row"][K]>;
};

export type InvoiceStatus = "draft" | "sent" | "partially_paid" | "paid" | "overdue" | "cancelled";
export type InvoiceRow = Omit<Row<"invoice_overview", "sent_at" | "paid_at" | "customer_email">, "status"> & { status: InvoiceStatus };
export type CustomerRow = Row<"customer_overview", "email" | "phone" | "company" | "archived_at">;
export type PaymentRow = Row<
  "payment_overview",
  "customer_id" | "invoice_id" | "reference" | "notes" | "provider" | "provider_transaction_id" | "voided_at" | "void_reason" | "created_by" | "customer_name" | "invoice_number"
>;
export type Workspace = Tables<"workspaces">;
export type WorkspaceSettings = Tables<"workspace_settings">;
export type PaymentMethod = Database["public"]["Enums"]["payment_method"];
export type BillTo = { name: string; company?: string; email?: string; phone?: string; address?: string };

export type Metrics = {
  bucket: "day" | "week" | "month";
  revenue: number; revenue_prev: number; expenses: number; expenses_prev: number;
  outstanding: number; outstanding_count: number; overdue: number; overdue_count: number; invoiced: number;
  invoice_status: { status: InvoiceStatus; count: number; total: number }[];
  series: { date: string; revenue: number; expenses: number; invoiced: number }[];
  expense_categories: { name: string; total: number }[];
};

/** Everything needed to draw an invoice on screen, on paper or for the customer. */
export type InvoiceDocument = {
  number: string; status: InvoiceStatus; currency: string; issue_date: string; due_date: string; bill_to: BillTo;
  subtotal: number; discount_amount: number; tax_rate: number; tax_amount: number; total: number; amount_paid: number;
  notes: string | null; payment_instructions: string | null; footer: string | null;
  items: { description: string; quantity: number; unit_price: number; amount: number }[];
  business: { name: string; email: string | null; phone: string | null; address: string | null; logo_path: string | null; is_demo: boolean };
};
