import type { Metadata } from "next";
import { BackLink } from "@/components/app/back-link";
import { ExpenseForm } from "@/components/app/expense-form";
import { PageHeader } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";

export const metadata: Metadata = { title: "Add expense" };

export default async function NewExpensePage() {
  const { supabase, workspace, today } = await requireContext("expenses.write");
  const { data } = await supabase.from("expense_categories").select("id, name").eq("workspace_id", workspace.id).order("name");
  return <><PageHeader back={<BackLink href="/expenses">Expenses</BackLink>} title="Add expense" /><ExpenseForm currency={workspace.currency} categories={data ?? []} values={{ title: "", description: "", amount: "", categoryId: "", method: "bank_transfer", spentOn: today }} /></>;
}
