import { beforeAll, describe, expect, it } from "vitest";
import { addMember, anon, createCustomer, createUser, createWorkspace, must, pay, saveInvoice, sentInvoice, type TestUser } from "./helpers";

/** Mallory owns workspace B and attacks workspace A with valid credentials and known ids. */
describe("tenant isolation", () => {
  let alice: TestUser, mallory: TestUser, A: string, B: string, customerA: string, customerB: string, invoiceA: string, paymentA: string, categoryA: string, expenseA: string;

  beforeAll(async () => {
    [alice, mallory] = await Promise.all([createUser("alice"), createUser("mallory")]);
    [A, B] = await Promise.all([createWorkspace(alice, "A"), createWorkspace(mallory, "B")]);
    [customerA, customerB] = await Promise.all([createCustomer(alice, A), createCustomer(mallory, B)]);
    invoiceA = await sentInvoice(alice, A, customerA);
    paymentA = must(await pay(alice, A, invoiceA, 40_000));
    categoryA = must(await alice.db.from("expense_categories").select("id").limit(1).single()).id;
    expenseA = must(await alice.db.from("expenses").insert({ workspace_id: A, category_id: categoryA, title: "Rent", amount: 5000, spent_on: "2026-01-01" }).select("id").single()).id;
  });

  const tables = ["workspaces", "workspace_members", "workspace_settings", "customers", "invoices", "invoice_items", "payments", "expense_categories",
    "expenses", "activity_logs", "notifications", "invoice_overview", "customer_overview", "payment_overview"] as const;

  it.each(tables)("%s: no rows from another workspace are readable", async (table) => {
    const column = table === "workspaces" ? "id" : "workspace_id";
    const own = must(await alice.db.from(table as "customers").select("*").eq(column as "id", A));
    expect(own.length).toBeGreaterThan(0);
    const foreign = must(await mallory.db.from(table as "customers").select("*").eq(column as "id", A));
    expect(foreign).toEqual([]);
  });

  it.each([...tables, "invitations", "webhook_events", "contact_messages", "payment_attempts", "profiles"])("%s: signed-out visitors are refused", async (table) => {
    const { data, error } = await anon.from(table as "customers").select("*");
    expect(error ?? data).toBeTruthy();
    expect(data ?? []).toEqual([]);
    expect(error?.code).toBe("42501");
  });

  it("server-only tables are closed to signed-in users too", async () => {
    for (const table of ["webhook_events", "contact_messages", "payment_attempts"] as const) {
      expect((await mallory.db.from(table).select("*")).error?.code).toBe("42501");
    }
  });

  it("does not leak colleagues' profiles to strangers", async () => {
    expect(must(await mallory.db.from("profiles").select("id").eq("id", alice.id))).toEqual([]);
  });

  it("cannot update another workspace's rows by id", async () => {
    expect(must(await mallory.db.from("customers").update({ name: "pwned" }).eq("id", customerA).select())).toEqual([]);
    expect(must(await mallory.db.from("expenses").update({ amount: 1 }).eq("id", expenseA).select())).toEqual([]);
    expect(must(await mallory.db.from("workspaces").update({ name: "pwned" }).eq("id", A).select())).toEqual([]);
    expect(must(await mallory.db.from("workspace_settings").update({ next_invoice_number: 9 }).eq("workspace_id", A).select())).toEqual([]);
  });

  it("cannot insert into another workspace", async () => {
    expect((await mallory.db.from("customers").insert({ workspace_id: A, name: "x" })).error?.code).toBe("42501");
    expect((await mallory.db.from("expenses").insert({ workspace_id: A, category_id: categoryA, title: "x", amount: 1, spent_on: "2026-01-01" })).error?.code).toBe("42501");
  });

  it("cannot link its own records to another workspace's", async () => {
    // rejected by the composite foreign key, not only by policy
    expect((await mallory.db.from("expenses").insert({ workspace_id: B, category_id: categoryA, title: "x", amount: 1, spent_on: "2026-01-01" })).error?.code).toBe("23503");
    expect((await saveInvoice(mallory, B, customerA)).error?.message).toMatch(/customer from this workspace/);
    expect((await pay(mallory, B, invoiceA, 100)).error?.message).toMatch(/Invoice not found/);
    expect((await pay(mallory, B, null, 100, undefined, { customer: customerA })).error?.code).toBe("23503");
  });

  it("cannot run operations on another workspace", async () => {
    expect((await saveInvoice(mallory, A, customerA)).error?.code).toBe("42501");
    expect((await pay(mallory, A, invoiceA, 100)).error?.code).toBe("42501");
    expect((await mallory.db.rpc("cancel_invoice", { p_invoice: invoiceA })).error?.message).toBe("Invoice not found.");
    expect((await mallory.db.rpc("mark_invoice_sent", { p_invoice: invoiceA })).error?.message).toBe("Invoice not found.");
    expect((await mallory.db.rpc("void_payment", { p_payment: paymentA, p_reason: "" })).error?.message).toBe("Payment not found.");
    expect((await mallory.db.rpc("workspace_metrics", { p_workspace: A, p_from: "2026-01-01", p_to: "2026-01-31" })).error?.code).toBe("42501");
    expect((await mallory.db.rpc("customer_report", { p_workspace: A, p_from: "2026-01-01", p_to: "2026-01-31" })).error?.code).toBe("42501");
    expect((await mallory.db.rpc("transfer_ownership", { p_workspace: A, p_new_owner: mallory.id })).error?.code).toBe("42501");
    expect((await mallory.db.rpc("set_member_role", { p_workspace: A, p_user: alice.id, p_role: "staff" })).error?.code).toBe("42501");
    expect((await mallory.db.rpc("remove_member", { p_workspace: A, p_user: alice.id })).error?.message).toBe("Member not found.");
    expect((await mallory.db.rpc("create_invitation", { p_workspace: A, p_email: mallory.email, p_role: "admin", p_token_hash: "h" })).error?.code).toBe("42501");
  });

  it("cannot write tables that only functions may change, even in its own workspace", async () => {
    const attempts = [
      mallory.db.from("payments").insert({ workspace_id: B, amount: 1, currency: "NGN", method: "cash", paid_on: "2026-01-01" }),
      mallory.db.from("invoices").update({ amount_paid: 1 }).eq("workspace_id", B),
      mallory.db.from("workspace_members").insert({ workspace_id: A, user_id: mallory.id, role: "admin" }),
      mallory.db.from("workspace_members").update({ role: "staff" }).eq("user_id", mallory.id),
      mallory.db.from("customers").update({ workspace_id: A }).eq("id", customerB),
      mallory.db.from("customers").delete().eq("id", customerB),
      mallory.db.from("activity_logs").delete().eq("workspace_id", B),
      mallory.db.from("workspaces").update({ is_demo: false }).eq("id", B),
    ];
    for (const result of await Promise.all(attempts)) expect(result.error?.code).toBe("42501");
  });

  it("cannot call server-only functions", async () => {
    const calls = [
      mallory.db.rpc("confirm_provider_payment", { p_tx_ref: "x", p_provider: "flutterwave", p_transaction_id: "1", p_amount: 1, p_currency: "NGN", p_reference: "" }),
      mallory.db.rpc("sweep_due_invoices"), mallory.db.rpc("claim_notification_emails"),
      mallory.db.rpc("hit_rate_limit", { p_key: "x", p_max: 1, p_window_seconds: 1 }),
      anon.rpc("create_demo_workspace"), anon.rpc("workspace_metrics", { p_workspace: A, p_from: "2026-01-01", p_to: "2026-01-31" }),
    ];
    for (const result of await Promise.all(calls)) expect(result.error?.code).toBe("42501");
  });

  it("removing a member cuts off access immediately, even with a live token", async () => {
    const bob = await addMember(alice, A, "manager", "bob");
    expect(must(await bob.db.from("customers").select("id")).length).toBeGreaterThan(0);
    must(await alice.db.rpc("remove_member", { p_workspace: A, p_user: bob.id }).then((r) => ({ data: true, error: r.error })));
    expect(must(await bob.db.from("customers").select("id"))).toEqual([]);
    expect(must(await bob.db.from("notifications").select("id"))).toEqual([]);
  });

  describe("files", () => {
    const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], { type: "image/png" });
    it("keeps receipts private to the workspace", async () => {
      const path = `${A}/${crypto.randomUUID()}.png`;
      expect((await alice.db.storage.from("receipts").upload(path, png, { contentType: "image/png" })).error).toBeNull();
      expect((await alice.db.storage.from("receipts").createSignedUrl(path, 60)).error).toBeNull();
      expect((await mallory.db.storage.from("receipts").createSignedUrl(path, 60)).error).toBeTruthy();
      expect((await mallory.db.storage.from("receipts").download(path)).error).toBeTruthy();
      expect((await anon.storage.from("receipts").download(path)).error).toBeTruthy();
      expect(must(await mallory.db.storage.from("receipts").list(A))).toEqual([]);
      await mallory.db.storage.from("receipts").remove([path]);
      expect((await alice.db.storage.from("receipts").download(path)).error).toBeNull();
    });
    it("rejects uploads into another workspace and disallowed types", async () => {
      expect((await mallory.db.storage.from("receipts").upload(`${A}/x.png`, png, { contentType: "image/png" })).error).toBeTruthy();
      expect((await mallory.db.storage.from("branding").upload(`${A}/x.png`, png, { contentType: "image/png" })).error).toBeTruthy();
      expect((await alice.db.storage.from("receipts").upload(`${A}/x.html`, new Blob(["<script>"]), { contentType: "text/html" })).error).toBeTruthy();
    });
    it("cannot point a record at another workspace's file", async () => {
      expect((await mallory.db.from("workspaces").update({ logo_path: `${A}/logo.png` }).eq("id", B)).error?.code).toBe("23514");
    });
  });
});
