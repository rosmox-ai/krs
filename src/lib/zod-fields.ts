import { z } from "zod";

/** Form text → number. Blank fails with `message`; "1,250.5" is accepted. */
export function moneyField(message: string, { allowNegative = false } = {}) {
  const base = z.number({ error: message });
  return z.preprocess(
    (v) => (v === "" || v == null ? undefined : Number(String(v).replace(/,/g, ""))),
    (allowNegative ? base : base.nonnegative("Can't be negative")).transform(
      (n) => Math.round(n * 100) / 100,
    ),
  );
}

/** Optional 10-digit phone. Spaces and +91 are removed. */
export const phoneField = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|0)(?=\d{10}$)/, ""))
  .refine((v) => v === "" || /^\d{10}$/.test(v), "Enter a 10-digit phone number");

export const isoDateField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
