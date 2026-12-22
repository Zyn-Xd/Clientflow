"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbFailure, fail, ok, workspaceAction } from "@/lib/action";
import { parseMoney } from "@/lib/money";
import { readUpload, removeUpload, storeUpload } from "@/lib/uploads";
import { categorySchema, expenseSchema } from "@/lib/validations";
import type { PaymentMethod } from "@/types/domain";

export const saveExpense = async (id: string | null, removeReceipt: boolean, files: FormData | null, input: unknown) =>
  workspaceAction("expenses.write", expenseSchema, input, async (v, { supabase, workspace }) => {
    const amount = parseMoney(v.amount, workspace.currency);
    if (!amount) return fail("Check the highlighted fields.", { amount: `Not a valid ${workspace.currency} amount` });
    let previous: string | null = null;
    if (id) {
      const { data } = await supabase.from("expenses").select("receipt_path").eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
      if (!data) return fail("Expense not found.");
      previous = data.receipt_path;
    }
    const upload = await readUpload("receipts", files);
    const receipt = upload ? await storeUpload(supabase, workspace.id, upload) : removeReceipt ? null : previous;
    const row = { title: v.title, description: v.description || null, amount, category_id: v.categoryId, method: v.method as PaymentMethod, spent_on: v.spentOn, receipt_path: receipt };
    const { data, error } = await (id
      ? supabase.from("expenses").update(row).eq("id", id).eq("workspace_id", workspace.id)
      : supabase.from("expenses").insert({ id: randomUUID(), workspace_id: workspace.id, ...row })).select("id").maybeSingle();
    if (error || !data) {
      if (upload) await removeUpload(supabase, "receipts", receipt); // do not leave an orphaned file
      return error ? dbFailure(error) : fail("Expense not found.");
    }
    if (previous && previous !== receipt) await removeUpload(supabase, "receipts", previous);
    revalidatePath("/", "layout");
    return ok({ id: data.id });
  });

export const setExpenseArchived = async (id: string, archived: boolean) =>
  workspaceAction("expenses.write", z.object({ id: z.uuid(), archived: z.boolean() }), { id, archived }, async (v, { supabase, workspace }) => {
    const { data, error } = await supabase.from("expenses").update({ archived_at: v.archived ? new Date().toISOString() : null }).eq("id", v.id).eq("workspace_id", workspace.id).select("id").maybeSingle();
    if (error) return dbFailure(error);
    if (!data) return fail("Expense not found.");
    revalidatePath("/", "layout");
    return ok();
  });

export const addCategory = async (input: unknown) =>
  workspaceAction("expenses.write", categorySchema, input, async ({ name }, { supabase, workspace }) => {
    const { data, error } = await supabase.from("expense_categories").insert({ workspace_id: workspace.id, name }).select("id, name").single();
    if (error) return dbFailure(error, "You already have a category with that name.");
    revalidatePath("/expenses", "layout");
    return ok(data);
  });
