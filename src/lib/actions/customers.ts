"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbFailure, fail, ok, workspaceAction } from "@/lib/action";
import { customerSchema } from "@/lib/validations";

const DUPLICATE = "Another active customer already uses that email address.";
const toRow = (v: z.output<typeof customerSchema>) => ({
  name: v.name, email: v.email.toLowerCase() || null, phone: v.phone || null, company: v.company || null, address: v.address || null, notes: v.notes || null,
  tags: [...new Set(v.tags.split(",").map((t) => t.trim().toLowerCase().slice(0, 30)).filter(Boolean))],
});

export const saveCustomer = async (id: string | null, input: unknown) =>
  workspaceAction("customers.write", customerSchema, input, async (v, { supabase, workspace }) => {
    const query = id
      ? supabase.from("customers").update(toRow(v)).eq("id", id).eq("workspace_id", workspace.id)
      : supabase.from("customers").insert({ workspace_id: workspace.id, ...toRow(v) });
    const { data, error } = await query.select("id").maybeSingle();
    if (error?.code === "23505") return fail(DUPLICATE, { email: "Already used by another customer" });
    if (error) return dbFailure(error);
    if (!data) return fail("Customer not found.");
    revalidatePath("/", "layout");
    return ok({ id: data.id });
  });

export const setCustomerArchived = async (id: string, archived: boolean) =>
  workspaceAction("customers.archive", z.object({ id: z.uuid(), archived: z.boolean() }), { id, archived }, async (v, { supabase, workspace }) => {
    const { data, error } = await supabase.from("customers").update({ archived_at: v.archived ? new Date().toISOString() : null }).eq("id", v.id).eq("workspace_id", workspace.id).select("id").maybeSingle();
    if (error) return dbFailure(error, DUPLICATE);
    if (!data) return fail("Customer not found.");
    revalidatePath("/", "layout");
    return ok();
  });
