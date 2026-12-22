"use client";
import { useState } from "react";
import { useForm, type DefaultValues, type FieldValues, type Path, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import type { ActionResult } from "@/lib/action";

/** React Hook Form with a Zod schema, submitting to a server action and mapping its errors back to fields. */
export function useActionForm<Values extends FieldValues, T = undefined>({ schema, defaultValues, action, onSuccess }: {
  schema: z.ZodType<unknown, Values>;
  defaultValues: DefaultValues<Values>;
  action: (values: Values) => Promise<ActionResult<T>>;
  onSuccess?: (data: T) => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  // Values are submitted as typed; the server parses them again with the same schema.
  const form = useForm<Values>({ resolver: zodResolver(schema as never, undefined, { raw: true }) as unknown as Resolver<Values>, defaultValues });
  const submit = form.handleSubmit(async (values) => {
    setFormError(null);
    let result: ActionResult<T>;
    try {
      result = await action(values);
    } catch {
      return setFormError("We could not reach the server. Check your connection and try again.");
    }
    // a redirecting action resolves without a result
    if (!result) return;
    if (result.ok) return onSuccess?.(result.data);
    setFormError(result.error);
    for (const [path, message] of Object.entries(result.fieldErrors ?? {})) form.setError(path as Path<Values>, { message });
  });
  return { ...form, submit, formError, submitting: form.formState.isSubmitting, errors: form.formState.errors };
}
