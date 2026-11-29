import type { z } from "zod";

/**
 * Result of a form server action, used with useActionState. `errors` maps a
 * field name to its first message; `message` is a form-level message.
 */
export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
};

export const emptyFormState: FormState = {};

/** First message per field from a Zod error. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    errors[key] ??= issue.message;
  }
  return errors;
}

/** Plain object from FormData; checkboxes become booleans when listed. */
export function formValues(formData: FormData, booleans: string[] = []) {
  const values: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("$")) continue; // React's internal action fields
    values[key] = typeof value === "string" ? value.trim() : value;
  }
  for (const key of booleans) values[key] = formData.get(key) === "on";
  return values;
}

/** Thrown by services when a business rule rejects the input. */
export class RuleError extends Error {
  constructor(
    message: string,
    public field?: string,
  ) {
    super(message);
    this.name = "RuleError";
  }
}

export function ruleErrorState(err: unknown): FormState {
  if (err instanceof RuleError) {
    return err.field
      ? { errors: { [err.field]: err.message }, message: err.message }
      : { message: err.message };
  }
  throw err;
}
