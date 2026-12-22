import "server-only";
import type { AppContext } from "@/lib/auth";

/** Active customers for a picker, plus the current one even if it has since been archived. */
export async function customerOptions({ supabase, workspace }: Pick<AppContext, "supabase" | "workspace">, include?: string) {
  let query = supabase.from("customers").select("id, name, company").eq("workspace_id", workspace.id);
  query = include ? query.or(`archived_at.is.null,id.eq.${include}`) : query.is("archived_at", null);
  const { data, error } = await query.order("name").limit(1000);
  if (error) throw new Error("Could not load customers.", { cause: error });
  return data;
}
