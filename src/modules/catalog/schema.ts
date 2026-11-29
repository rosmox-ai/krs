import { z } from "zod";

import { entitySchema } from "@/lib/db/types";
import { moneyField } from "@/lib/zod-fields";

export const categorySchema = entitySchema.extend({
  name: z.string().min(1),
  sortOrder: z.number().int(),
});
export type Category = z.infer<typeof categorySchema>;

/** Unit of measure: Kg, Pc, Bunch… */
export const unitSchema = entitySchema.extend({
  name: z.string().min(1),
  symbol: z.string().min(1),
  allowDecimal: z.boolean(),
});
export type Unit = z.infer<typeof unitSchema>;

/** Anything the business sells. */
export const itemSchema = entitySchema.extend({
  code: z.string().min(1),
  name: z.string().min(1),
  categoryId: z.string(),
  unitId: z.string(),
  /** Rate used when no customer price list covers the item. */
  defaultRate: z.number().nonnegative(),
  /** Other names customers use (local names, spellings), for reading pasted orders. */
  aliases: z.array(z.string()).default([]),
  active: z.boolean(),
  sortOrder: z.number().int(),
});
export type Item = z.infer<typeof itemSchema>;

/** What the item form sends. Code is optional: the next number is used. */
export const itemInputSchema = z.object({
  name: z.string().trim().min(1, "Enter the item name").max(80),
  code: z.string().trim().max(20),
  categoryId: z.string().min(1, "Pick a category"),
  unitId: z.string().min(1, "Pick a unit"),
  defaultRate: moneyField("Enter a rate"),
  aliases: z
    .string()
    .transform((v) => [...new Set(v.split(",").map((a) => a.trim().toLowerCase()).filter(Boolean))]),
  active: z.boolean(),
});
export type ItemInput = z.infer<typeof itemInputSchema>;

export const rateChangeSchema = z.array(
  z.object({ id: z.string(), rate: z.number().nonnegative() }),
);
