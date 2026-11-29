import { z } from "zod";

import { entitySchema } from "@/lib/db/types";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const priceEntrySchema = z.object({
  itemId: z.string(),
  rate: z.number().nonnegative(),
});
export type PriceEntry = z.infer<typeof priceEntrySchema>;

/**
 * Rates agreed with a customer for a period. After `validTo` the list
 * expires and the item falls back to its default rate until the list is
 * renewed. `customerId: null` is reserved for a future shared list.
 */
export const priceListSchema = entitySchema
  .extend({
    name: z.string().min(1),
    customerId: z.string().nullable(),
    validFrom: isoDate,
    validTo: isoDate.nullable(),
    entries: z.array(priceEntrySchema),
    notes: z.string(),
  })
  .refine((p) => !p.validTo || p.validTo >= p.validFrom, {
    message: "End date must be on or after the start date",
    path: ["validTo"],
  });
export type PriceList = z.infer<typeof priceListSchema>;

const optionalEnd = z.preprocess((v) => (v === "" || v == null ? null : v), isoDate.nullable());

/** Name, customer and validity. Name is optional: one is made from the dates. */
export const priceListDetailsInputSchema = z
  .object({
    customerId: z.string().min(1, "Pick a customer"),
    name: z.string().trim().max(80),
    validFrom: isoDate,
    validTo: optionalEnd,
    notes: z.string().trim().max(300),
  })
  .refine((p) => !p.validTo || p.validTo >= p.validFrom, {
    message: "End date must be on or after the start date",
    path: ["validTo"],
  });
export type PriceListDetailsInput = z.infer<typeof priceListDetailsInputSchema>;

export const rateSources = ["default", "current", "empty"] as const;
export type RateSource = (typeof rateSources)[number];

export const priceListCreateInputSchema = z
  .object({
    customerId: z.string().min(1, "Pick a customer"),
    name: z.string().trim().max(80),
    validFrom: isoDate,
    validTo: optionalEnd,
    notes: z.string().trim().max(300),
    startFrom: z.enum(rateSources),
  })
  .refine((p) => !p.validTo || p.validTo >= p.validFrom, {
    message: "End date must be on or after the start date",
    path: ["validTo"],
  });
export type PriceListCreateInput = z.infer<typeof priceListCreateInputSchema>;

export const priceListRenewInputSchema = z
  .object({
    name: z.string().trim().max(80),
    validFrom: isoDate,
    validTo: optionalEnd,
    adjustPercent: z.preprocess(
      (v) => (v === "" || v == null ? 0 : Number(v)),
      z.number({ error: "Enter a percentage" }).min(-90).max(500),
    ),
    roundRates: z.boolean(),
  })
  .refine((p) => !p.validTo || p.validTo >= p.validFrom, {
    message: "End date must be on or after the start date",
    path: ["validTo"],
  });
export type PriceListRenewInput = z.infer<typeof priceListRenewInputSchema>;

export const priceEntriesInputSchema = z.array(priceEntrySchema);
