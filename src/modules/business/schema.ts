import { z } from "zod";

import { entitySchema } from "@/lib/db/types";

/** Settings for the business running this app (one row per tenant). */
export const businessSchema = entitySchema.extend({
  name: z.string().min(1),
  legalName: z.string(),
  tagline: z.string(),
  address: z.string(),
  phones: z.array(z.string()),
  email: z.string(),
  /** Optional tax / registration number shown on invoices. */
  taxId: z.string(),
  /** What the tax / registration number is called on invoices, e.g. "PAN No". */
  taxIdLabel: z.string().default("PAN No"),
  /** Printed at the bottom of invoices (bank details, terms…). */
  invoiceFooter: z.string().default(""),
  invoicePrefix: z.string().min(1),
  orderPrefix: z.string().min(1),
  /** Month (1-12) the financial year starts, used for invoice numbering. */
  fyStartMonth: z.number().int().min(1).max(12),
  currency: z.string(),
  locale: z.string(),
  timezone: z.string(),
  /** Warn this many days before a price list expires. */
  priceExpiryWarningDays: z.number().int().min(0),
});

export type Business = z.infer<typeof businessSchema>;

/** What the settings form sends. */
export const businessInputSchema = z.object({
  name: z.string().trim().min(1, "Enter the business name").max(60),
  legalName: z.string().trim().max(120),
  tagline: z.string().trim().max(80),
  address: z.string().trim().max(300),
  phones: z
    .string()
    .transform((v) => v.split(",").map((p) => p.trim()).filter(Boolean))
    .refine((list) => list.length > 0, "Enter at least one phone number"),
  email: z.union([z.literal(""), z.email("Enter a valid email")]),
  taxIdLabel: z.string().trim().max(30),
  taxId: z.string().trim().max(40),
  invoiceFooter: z.string().trim().max(400),
  invoicePrefix: z.string().trim().min(1, "Enter a prefix").max(10).regex(/^[A-Za-z0-9]+$/, "Letters and numbers only"),
  orderPrefix: z.string().trim().min(1, "Enter a prefix").max(10).regex(/^[A-Za-z0-9]+$/, "Letters and numbers only"),
  priceExpiryWarningDays: z.coerce.number({ error: "Enter a number of days" }).int().min(0).max(90),
  nextInvoiceNumber: z.coerce.number({ error: "Enter a number" }).int().min(1),
});
export type BusinessInput = z.infer<typeof businessInputSchema>;
