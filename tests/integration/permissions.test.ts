import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { PERMISSIONS, ROLES, roleCan } from "@/lib/permissions";
import { addMember, createCustomer, createUser, createWorkspace, must, pay, saveInvoice, sentInvoice, type TestUser } from "./helpers";

describe("roles", () => {
  let owner: TestUser, admin: TestUser, manager: TestUser, staff: TestUser, ws: string, customer: string, invoice: string;
  beforeAll(async () => {
    owner = await createUser("owner");
    ws = await createWorkspace(owner);
    [admin, manager, staff] = await Promise.all([addMember(owner, ws, "admin"), addMember(owner, ws, "manager"), addMember(owner, ws, "staff")]);
    customer = await createCustomer(owner, ws);
    invoice = await sentInvoice(owner, ws, customer);
    must(await pay(owner, ws, invoice, 1000));
  });

  it("the UI matrix gives each role what the database gives it", async () => {
    // probe permissions that are observable as reads
    const probes = { "customers.view": "customers", "invoices.view": "invoices", "payments.view": "payments", "expenses.view": "expense_categories", "activity.view": "activity_logs", "team.view": "workspace_members" } as const;
    const users = { owner, admin, manager, staff };
    for (const role of ROLES) for (const [permission, table] of Object.entries(probes)) {
      const rows = must(await users[role].db.from(table).select("*").eq("workspace_id", ws));
      expect(rows.length > 0, `${role} ${permission}`).toBe(roleCan(role, permission as (typeof PERMISSIONS)[number]));
    }
    for (const role of ROLES) {
      const { error } = await users[role].db.rpc("workspace_metrics", { p_workspace: ws, p_from: "2026-01-01", p_to: "2026-01-02" });
      expect(!error, `${role} reports.view`).toBe(roleCan(role, "reports.view"));
    }
  });

  it("staff can prepare invoices but not touch money, archive or cancel", async () => {
    const id = must(await saveInvoice(staff, ws, customer));
    expect((await staff.db.rpc("cancel_invoice", { p_invoice: id })).error?.code).toBe("42501");
    expect((await pay(staff, ws, invoice, 100)).error?.code).toBe("42501");
    expect((await staff.db.from("customers").update({ archived_at: new Date().toISOString() }).eq("id", customer)).error?.code).toBe("42501");
    expect((await staff.db.from("customers").update({ phone: "1" }).eq("id", customer)).error).toBeNull();
  });

  it("managers cannot manage the team or settings", async () => {
    expect((await manager.db.rpc("create_invitation", { p_workspace: ws, p_email: "x@example.test", p_role: "staff", p_token_hash: randomUUID() })).error?.code).toBe("42501");
    expect((await manager.db.rpc("set_member_role", { p_workspace: ws, p_user: staff.id, p_role: "manager" })).error?.code).toBe("42501");
    expect(must(await manager.db.from("workspaces").update({ name: "x" }).eq("id", ws).select())).toEqual([]);
    expect(must(await manager.db.from("invitations").select("id"))).toEqual([]);
  });

  it("nobody can escalate themselves", async () => {
    for (const user of [admin, manager, staff]) {
      expect((await user.db.rpc("set_member_role", { p_workspace: ws, p_user: user.id, p_role: "owner" })).error).toBeTruthy();
      expect((await user.db.rpc("set_member_role", { p_workspace: ws, p_user: user.id, p_role: "admin" })).error).toBeTruthy();
      expect((await user.db.rpc("transfer_ownership", { p_workspace: ws, p_new_owner: user.id })).error).toBeTruthy();
    }
  });

  it("admins cannot create, demote or remove admins or the owner", async () => {
    const other = await addMember(owner, ws, "admin", "admin2");
    expect((await admin.db.rpc("create_invitation", { p_workspace: ws, p_email: "y@example.test", p_role: "admin", p_token_hash: randomUUID() })).error?.message).toMatch(/Only the owner/);
    expect((await admin.db.rpc("set_member_role", { p_workspace: ws, p_user: other.id, p_role: "staff" })).error?.message).toMatch(/Only the owner/);
    expect((await admin.db.rpc("remove_member", { p_workspace: ws, p_user: other.id })).error?.message).toMatch(/Only the owner/);
    expect((await admin.db.rpc("remove_member", { p_workspace: ws, p_user: owner.id })).error?.message).toMatch(/owner cannot be removed/);
  });

  it("only the owner can change the settlement account", async () => {
    const change = { flutterwave_subaccount_id: "RS_ABCDEF1234567890" };
    expect((await admin.db.from("workspace_settings").update(change).eq("workspace_id", ws)).error?.message).toMatch(/Only the workspace owner/);
    expect((await owner.db.from("workspace_settings").update(change).eq("workspace_id", ws)).error).toBeNull();
  });

  it("invitations only work for the invited, verified address, and only once", async () => {
    const [invitee, stranger] = await Promise.all([createUser("invitee"), createUser("stranger")]);
    const hash = randomUUID();
    const id = must(await owner.db.rpc("create_invitation", { p_workspace: ws, p_email: invitee.email.toUpperCase(), p_role: "staff", p_token_hash: hash }));
    expect((await owner.db.from("invitations").select("token_hash")).error?.code).toBe("42501");
    expect((await stranger.db.rpc("accept_invitation", { p_token_hash: hash })).error?.message).toMatch(/different email/);
    expect(must(await invitee.db.rpc("my_invitations"))).toHaveLength(1);
    expect(must(await invitee.db.rpc("accept_invitation", { p_invitation: id }))).toBe(ws);
    expect((await invitee.db.rpc("accept_invitation", { p_token_hash: hash })).error?.message).toMatch(/no longer valid/);
  });

  it("revoked and renewed links stop working", async () => {
    const user = await createUser("late");
    const id = must(await owner.db.rpc("create_invitation", { p_workspace: ws, p_email: user.email, p_role: "staff", p_token_hash: "old-" + user.id }));
    expect((await owner.db.rpc("renew_invitation", { p_invitation: id, p_token_hash: "new-" + user.id })).error).toBeNull();
    expect((await user.db.rpc("accept_invitation", { p_token_hash: "old-" + user.id })).error).toBeTruthy();
    expect((await owner.db.rpc("revoke_invitation", { p_invitation: id })).error).toBeNull();
    expect((await user.db.rpc("accept_invitation", { p_token_hash: "new-" + user.id })).error?.message).toMatch(/no longer valid/);
  });

  it("ownership transfer swaps roles atomically", async () => {
    const [first, id] = await createUser("first").then(async (u) => [u, await createWorkspace(u)] as const);
    const second = await addMember(first, id, "staff", "second");
    expect((await first.db.rpc("transfer_ownership", { p_workspace: id, p_new_owner: second.id })).error).toBeNull();
    const roles = Object.fromEntries(must(await second.db.from("workspace_members").select("user_id, role").eq("workspace_id", id)).map((m) => [m.user_id, m.role]));
    expect(roles).toEqual({ [first.id]: "admin", [second.id]: "owner" });
  });
});
