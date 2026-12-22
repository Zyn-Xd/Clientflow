import { NextResponse } from "next/server";
import { getContext } from "@/lib/auth";
import { isUuid } from "@/lib/utils";

/** Checks access, then redirects to a link that works for one minute. */
export async function GET(_: Request, { params }: RouteContext<"/expenses/[id]/receipt">) {
  const { id } = await params;
  const context = await getContext();
  const missing = new Response("Not found", { status: 404 });
  if (!context?.can("expenses.view") || !isUuid(id)) return missing;
  const { data } = await context.supabase.from("expenses").select("receipt_path").eq("id", id).eq("workspace_id", context.workspace.id).maybeSingle();
  if (!data?.receipt_path) return missing;
  const { data: signed } = await context.supabase.storage.from("receipts").createSignedUrl(data.receipt_path, 60);
  return signed ? NextResponse.redirect(signed.signedUrl, { headers: { "Cache-Control": "no-store" } }) : missing;
}
