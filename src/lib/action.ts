import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { getContext, type AppContext } from "@/lib/auth";
import type { Permission } from "@/lib/permissions";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string; fieldErrors?: Record<string, string> };

export const ok = <T = undefined>(data?: T): ActionResult<T> => ({ ok: true, data: data as T });
export const fail = (error: string, fieldErrors?: Record<string, string>): ActionResult<never> => ({ ok: false, error, fieldErrors });

/** An error whose message is meant for the person using the app. */
export class UserError extends Error {}

type DbError = { code?: string; message: string; details?: string | null };

/** Turns a database error into something safe to show. Unexpected ones are logged by code only, without row data. */
export function dbFailure(error: DbError, duplicateMessage = "That already exists."): ActionResult<never> {
  if (error.code === "P0001") return fail(error.message);
  if (error.code === "42501") return fail("You do not have permission to do that.");
  if (error.code === "23505") return fail(duplicateMessage);
  if (error.code?.startsWith("22") || error.code?.startsWith("23")) return fail("Some of those details are not valid. Check them and try again.");
  console.error("[db]", error.code ?? "unknown");
  return fail("Something went wrong. Please try again.");
}

/** Checks sign-in, permission and input before running a workspace mutation. */
export async function workspaceAction<S extends z.ZodType, T>(
  permission: Permission | null,
  schema: S,
  input: unknown,
  run: (data: z.output<S>, context: AppContext) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    const context = await getContext();
    if (!context) return fail("Your session has ended. Sign in again.");
    if (permission && !context.can(permission)) return fail("You do not have permission to do that.");
    return await validated(schema, input, (data) => run(data, context));
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof UserError) return fail(error.message);
    console.error("[action]", error instanceof Error ? error.name : "unknown");
    return fail("Something went wrong. Please try again.");
  }
}

export async function validated<S extends z.ZodType, T>(schema: S, input: unknown, run: (data: z.output<S>) => Promise<ActionResult<T>>) {
  const parsed = schema.safeParse(input);
  if (parsed.success) return run(parsed.data);
  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
  return fail("Check the highlighted fields.", fieldErrors);
}

/** Generated RPC types mark every argument as required and non-null; Postgres accepts null for these. */
export const nullable = <T>(value: T | null | undefined) => (value ?? null) as T;
