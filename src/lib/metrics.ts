import "server-only";
import type { AppContext } from "@/lib/auth";
import type { DateRange } from "@/lib/dates";
import type { Metrics } from "@/types/domain";

export async function getMetrics({ supabase, workspace }: Pick<AppContext, "supabase" | "workspace">, range: DateRange) {
  const { data, error } = await supabase.rpc("workspace_metrics", { p_workspace: workspace.id, p_from: range.from, p_to: range.to });
  if (error) throw new Error("Could not load figures.", { cause: error });
  return data as unknown as Metrics;
}
