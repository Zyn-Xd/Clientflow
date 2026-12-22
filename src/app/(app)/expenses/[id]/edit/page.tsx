import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/app/back-link";
import { ArchiveExpenseButton, ExpenseForm } from "@/components/app/expense-form";
import { PageHeader } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { toDecimalString } from "@/lib/money";
import { isUuid } from "@/lib/utils";

export const metadata: Metadata = { title: "Expense" };

export default async function EditExpensePage({ params }: PageProps<"/expenses/[id]/edit">) {
  const { id } = await params;
  const { supabase, workspace } = await requireContext("expenses.write");
  if (!isUuid(id)) notFound();
  const [{ data: e }, { data: categories }] = await Promise.all([
    supabase.from("expenses").select("*").eq("id", id).eq("workspace_id", workspace.id).maybeSingle(),
    supabase.from("expense_categories").select("id, name").eq("workspace_id", workspace.id).order("name"),
  ]);
  if (!e) notFound();
  return (
    <>
      <PageHeader back={<BackLink href="/expenses">Expenses</BackLink>} title={e.title}><ArchiveExpenseButton id={id} title={e.title} archived={!!e.archived_at} /></PageHeader>
      <ExpenseForm id={id} currency={workspace.currency} categories={categories ?? []} hasReceipt={!!e.receipt_path} values={{ title: e.title, description: e.description ?? "", amount: toDecimalString(e.amount, workspace.currency), categoryId: e.category_id, method: e.method, spentOn: e.spent_on }} />
    </>
  );
}
