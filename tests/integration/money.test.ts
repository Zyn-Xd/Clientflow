import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { calculateTotals } from "@/lib/invoice-totals";
import { anon, createCustomer, createUser, createWorkspace, getInvoice, lagosDay, must, pay, saveInvoice, sentInvoice, service, type TestUser } from "./helpers";

describe("invoices, payments and reports", () => {
  let user: TestUser, ws: string, customer: string;
  beforeAll(async () => { user = await createUser("money"); ws = await createWorkspace(user); customer = await createCustomer(user, ws); });

  it("the database and the browser preview compute identical totals", async () => {
    const cases = [
      { q: ["1", "2.5", "0.333"], p: [9999, 333, 100001], type: "percent" as const, value: 12.5, tax: 7.5 },
      { q: ["3", "1.005"], p: [1, 199], type: "none" as const, value: 0, tax: 5 },
      { q: ["7.125"], p: [88888], type: "fixed" as const, value: 12345, tax: 17.25 },
      { q: ["1"], p: [50], type: "percent" as const, value: 1, tax: 1 },
    ];
    for (const c of cases) {
      const id = must(await saveInvoice(user, ws, customer, { items: c.q.map((quantity, i) => ({ description: "x", quantity, unit_price: c.p[i] })), discountType: c.type, discountValue: c.value, taxRate: c.tax }));
      const row = await getInvoice(user, id);
      const preview = calculateTotals({ items: c.q.map((quantity, i) => ({ quantity, unitPrice: c.p[i] })), discountType: c.type, discountValue: String(c.value), taxRate: String(c.tax) });
      expect({ subtotal: row.subtotal, discount: row.discount_amount, tax: row.tax_amount, total: row.total }).toEqual({ subtotal: preview.subtotal, discount: preview.discount, tax: preview.tax, total: preview.total });
    }
  });

  it("ignores totals smuggled in by the client", async () => {
    const items = [{ description: "x", quantity: "2", unit_price: 500, amount: 1, total: 1 }] as never;
    expect((await getInvoice(user, must(await saveInvoice(user, ws, customer, { items })))).total).toBe(1000);
  });

  it("rejects invalid invoices", async () => {
    expect((await saveInvoice(user, ws, customer, { items: [] })).error).toBeTruthy();
    expect((await saveInvoice(user, ws, customer, { items: [{ description: "x", quantity: "-1", unit_price: 5 }] })).error).toBeTruthy();
    expect((await saveInvoice(user, ws, customer, { items: [{ description: "x", quantity: "1", unit_price: -5 }] })).error).toBeTruthy();
    expect((await saveInvoice(user, ws, customer, { discountType: "fixed", discountValue: 100_001 })).error?.message).toMatch(/discount/);
    expect((await saveInvoice(user, ws, customer, { discountType: "percent", discountValue: 101 })).error).toBeTruthy();
    expect((await saveInvoice(user, ws, customer, { due: lagosDay(-1) })).error).toBeTruthy();
  });

  it("numbers stay unique under concurrent creation", async () => {
    const ids = await Promise.all(Array.from({ length: 12 }, async () => must(await saveInvoice(user, ws, customer))));
    const numbers = must(await user.db.from("invoices").select("number").in("id", ids)).map((r) => r.number);
    expect(new Set(numbers).size).toBe(12);
  });

  it("follows the status lifecycle through partial and full payment and voiding", async () => {
    const id = must(await saveInvoice(user, ws, customer));
    expect((await pay(user, ws, id, 100)).error?.message).toMatch(/Mark the invoice as sent/);
    await user.db.rpc("mark_invoice_sent", { p_invoice: id });
    expect((await getInvoice(user, id)).status).toBe("sent");
    must(await pay(user, ws, id, 30_000));
    expect(await getInvoice(user, id)).toMatchObject({ status: "partially_paid", amount_paid: 30_000, balance: 70_000 });
    expect((await saveInvoice(user, ws, customer, { invoice: id })).error?.message).toMatch(/Only draft or unpaid/);
    expect((await user.db.rpc("cancel_invoice", { p_invoice: id })).error?.message).toMatch(/has payments/);
    expect((await pay(user, ws, id, 70_001)).error?.message).toMatch(/more than the outstanding balance of NGN 700\.00/);
    const last = must(await pay(user, ws, id, 70_000));
    expect(await getInvoice(user, id)).toMatchObject({ status: "paid", balance: 0 });
    expect((await pay(user, ws, id, 1)).error?.message).toMatch(/already paid/);
    expect((await user.db.rpc("void_payment", { p_payment: last, p_reason: "Bounced" })).error).toBeNull();
    expect(await getInvoice(user, id)).toMatchObject({ status: "partially_paid", balance: 70_000, paid_at: null });
    expect((await user.db.rpc("void_payment", { p_payment: last, p_reason: "" })).error?.message).toMatch(/already voided/);
  });

  it("cancelled invoices are final", async () => {
    const id = await sentInvoice(user, ws, customer);
    expect((await user.db.rpc("cancel_invoice", { p_invoice: id })).error).toBeNull();
    expect((await pay(user, ws, id, 100)).error?.message).toMatch(/cancelled/);
    expect((await user.db.rpc("mark_invoice_sent", { p_invoice: id })).error?.message).toMatch(/cancelled/);
  });

  it("derives overdue from the due date", async () => {
    const id = await sentInvoice(user, ws, customer, { issue: lagosDay(-10), due: lagosDay(-1) });
    expect((await getInvoice(user, id)).status).toBe("overdue");
    const dueToday = await sentInvoice(user, ws, customer, { issue: lagosDay(-10), due: lagosDay() });
    expect((await getInvoice(user, dueToday)).status).toBe("sent");
  });

  it("a retried submission creates one payment, even concurrently", async () => {
    const id = await sentInvoice(user, ws, customer);
    const key = randomUUID();
    const results = await Promise.all(Array.from({ length: 6 }, () => pay(user, ws, id, 10_000, key)));
    expect(new Set(results.map(must)).size).toBe(1);
    expect((await getInvoice(user, id)).amount_paid).toBe(10_000);
  });

  it("concurrent payments cannot exceed the balance", async () => {
    const id = await sentInvoice(user, ws, customer);
    const results = await Promise.all(Array.from({ length: 5 }, () => pay(user, ws, id, 60_000)));
    expect(results.filter((r) => !r.error)).toHaveLength(1);
    expect((await getInvoice(user, id)).amount_paid).toBe(60_000);
  });

  it("manual entry cannot pose as an online payment or be dated in the future", async () => {
    const id = await sentInvoice(user, ws, customer);
    expect((await user.db.rpc("record_payment", { p_workspace: ws, p_invoice: id, p_customer: customer, p_amount: 1, p_method: "online", p_reference: "", p_paid_on: lagosDay(), p_notes: "", p_idempotency_key: randomUUID() })).error?.message).toMatch(/automatically/);
    expect((await pay(user, ws, id, 1, undefined, { date: lagosDay(1) })).error?.message).toMatch(/future/);
  });

  describe("provider payments", () => {
    const confirm = (ref: string, tx: string, amount: number, currency = "NGN") =>
      service.rpc("confirm_provider_payment", { p_tx_ref: ref, p_provider: "flutterwave", p_transaction_id: tx, p_amount: amount, p_currency: currency, p_reference: "FLW" }).then(must);
    const attempt = async (invoice: string, amount = 100_000) => {
      const tx_ref = randomUUID();
      must(await service.from("payment_attempts").insert({ workspace_id: ws, invoice_id: invoice, tx_ref, amount, currency: "NGN" }).select());
      return tx_ref;
    };
    it("records once however many times it is delivered", async () => {
      const id = await sentInvoice(user, ws, customer);
      const ref = await attempt(id), tx = randomUUID();
      const outcomes = await Promise.all(Array.from({ length: 6 }, () => confirm(ref, tx, 100_000)));
      expect(outcomes.sort()).toEqual(["duplicate", "duplicate", "duplicate", "duplicate", "duplicate", "recorded"]);
      expect(await getInvoice(user, id)).toMatchObject({ status: "paid", amount_paid: 100_000 });
      const [payment] = must(await user.db.from("payments").select("*").eq("invoice_id", id));
      expect(payment).toMatchObject({ source: "provider", method: "online", provider_transaction_id: tx });
      expect((await user.db.rpc("void_payment", { p_payment: payment.id, p_reason: "" })).error?.message).toMatch(/Flutterwave dashboard/);
    });
    it("does not apply a wrong amount, currency or unknown reference", async () => {
      const id = await sentInvoice(user, ws, customer);
      expect(await confirm(await attempt(id), randomUUID(), 100)).toBe("mismatch");
      expect(await confirm(await attempt(id), randomUUID(), 100_000, "USD")).toBe("mismatch");
      expect(await confirm("nope", randomUUID(), 100_000)).toBe("unknown_reference");
      expect((await getInvoice(user, id)).status).toBe("sent");
    });
    it("keeps money received after an invoice was already settled by hand", async () => {
      const id = await sentInvoice(user, ws, customer);
      const ref = await attempt(id);
      must(await pay(user, ws, id, 100_000));
      expect(await confirm(ref, randomUUID(), 100_000)).toBe("recorded");
      expect(await getInvoice(user, id)).toMatchObject({ status: "paid", amount_paid: 200_000, balance: 0 });
    });
  });

  it("the share link shows sent invoices only and no internal ids", async () => {
    const id = must(await saveInvoice(user, ws, customer));
    const { public_token } = must(await user.db.from("invoices").select("public_token").eq("id", id).single());
    expect((await anon.rpc("get_public_invoice", { p_token: public_token })).data).toBeNull();
    await user.db.rpc("mark_invoice_sent", { p_invoice: id });
    const shared = JSON.stringify(must(await anon.rpc("get_public_invoice", { p_token: public_token })));
    expect(shared).toContain('"number"');
    for (const secret of [id, customer, user.id, "RS_"]) expect(shared).not.toContain(secret);
  });

  it("dashboard figures equal the underlying records", async () => {
    const u = await createUser("metrics"), w = await createWorkspace(u), c = await createCustomer(u, w);
    const inv = await sentInvoice(u, w, c, { issue: lagosDay(-20), due: lagosDay(-5) });
    must(await pay(u, w, inv, 25_000, undefined, { date: lagosDay(-3) }));
    must(await pay(u, w, null, 7_000, undefined, { customer: c }));
    must(await pay(u, w, null, 9_000, undefined, { date: lagosDay(-10) })); // previous period
    const voided = must(await pay(u, w, null, 5_000));
    await u.db.rpc("void_payment", { p_payment: voided, p_reason: "" });
    const cat = must(await u.db.from("expense_categories").select("id").limit(1).single()).id;
    const expense = { workspace_id: w, category_id: cat, title: "x", spent_on: lagosDay() };
    must(await u.db.from("expenses").insert([{ ...expense, amount: 4_000 }, { ...expense, amount: 1_000, spent_on: lagosDay(-8) }]).select());
    const archived = must(await u.db.from("expenses").insert({ ...expense, amount: 99 }).select("id").single()).id;
    await u.db.from("expenses").update({ archived_at: new Date().toISOString() }).eq("id", archived);
    const m = must(await u.db.rpc("workspace_metrics", { p_workspace: w, p_from: lagosDay(-6), p_to: lagosDay() })) as Record<string, unknown> & { series: { revenue: number; expenses: number }[] };
    expect(m).toMatchObject({ revenue: 32_000, revenue_prev: 9_000, expenses: 4_000, expenses_prev: 1_000, outstanding: 75_000, overdue: 75_000, overdue_count: 1 });
    expect(m.series).toHaveLength(7);
    expect(m.series.reduce((s, b) => s + b.revenue, 0)).toBe(32_000);
    const month = must(await u.db.rpc("workspace_metrics", { p_workspace: w, p_from: lagosDay(-60), p_to: lagosDay() })) as typeof m;
    expect(month.series.reduce((s, b) => s + b.revenue, 0)).toBe(41_000);
    expect(must(await u.db.rpc("customer_report", { p_workspace: w, p_from: lagosDay(-6), p_to: lagosDay() }))).toMatchObject([{ paid: 32_000, outstanding: 75_000 }]);
    expect((await u.db.from("workspaces").update({ currency: "USD" }).eq("id", w)).error?.message).toMatch(/Currency cannot be changed/);
  });

  it("due reminders are sent once and respect muting", async () => {
    const u = await createUser("due"), w = await createWorkspace(u), c = await createCustomer(u, w);
    await sentInvoice(u, w, c, { issue: lagosDay(-20), due: lagosDay(-5) });
    await sentInvoice(u, w, c, { due: lagosDay(2) });
    await Promise.all([u.db.rpc("refresh_due_notifications", { p_workspace: w }), u.db.rpc("refresh_due_notifications", { p_workspace: w })]);
    expect(must(await u.db.from("notifications").select("title").eq("type", "invoice_due"))).toHaveLength(2);
    await u.db.from("workspace_members").update({ muted_types: ["invoice_due"] }).eq("workspace_id", w).eq("user_id", u.id);
    await sentInvoice(u, w, c, { due: lagosDay(1) });
    await u.db.rpc("refresh_due_notifications", { p_workspace: w });
    expect(must(await u.db.from("notifications").select("title").eq("type", "invoice_due"))).toHaveLength(2);
  });

  it("builds a labelled demo workspace once", async () => {
    const u = await createUser("demo");
    const id = must(await u.db.rpc("create_demo_workspace"));
    expect(must(await u.db.rpc("create_demo_workspace"))).toBe(id);
    expect(must(await u.db.from("workspaces").select("is_demo").eq("id", id).single()).is_demo).toBe(true);
    expect(must(await u.db.from("invoice_overview").select("status"))).toHaveLength(26);
  });
});
