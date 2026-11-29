import { z } from "zod";

import { entitySchema } from "@/lib/db/types";
import { billingTypes } from "@/modules/customers/schema";

/**
 * Invoice lines copy the item name, unit and rate at billing time, so later
 * changes to items or prices never alter an issued invoice.
 */
export const invoiceLineSchema = z.object({
  itemId: z.string(),
  name: z.string(),
  unit: z.string(),
  qty: z.number().nonnegative(),
  rate: z.number().nonnegative(),
  amount: z.number().nonnegative(),
});
export type InvoiceLine = z.infer<typeof invoiceLineSchema>;

export const invoiceStatuses = ["issued", "cancelled"] as const;
export type InvoiceStatus = (typeof invoiceStatuses)[number];

export const invoiceSchema = entitySchema.extend({
  number: z.string(),
  financialYear: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  customerId: z.string(),
  locationId: z.string(),
  /** Orders billed by this invoice (one location, one delivery day). */
  orderIds: z.array(z.string()).default([]),
  /** The day the goods were delivered; rates follow this date. */
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  paymentType: z.enum(billingTypes),
  lines: z.array(invoiceLineSchema).min(1),
  subtotal: z.number(),
  discount: z.number().nonnegative(),
  /** Difference from rounding the total to whole rupees. */
  roundOff: z.number().default(0),
  total: z.number(),
  /** Set when a cash invoice was paid on delivery. */
  paymentId: z.string().nullable().default(null),
  status: z.enum(invoiceStatuses),
  notes: z.string(),
});
export type Invoice = z.infer<typeof invoiceSchema>;

/** What the invoice editor sends. */
export const invoiceInputSchema = z.object({
  customerId: z.string().min(1, "Pick a customer"),
  locationId: z.string().min(1, "Pick a location"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  orderIds: z.array(z.string()),
  paymentType: z.enum(billingTypes),
  paidNow: z.boolean().default(false),
  paymentMode: z.enum(["cash", "upi", "bank", "cheque"]).default("cash"),
  lines: z
    .array(
      z.object({
        itemId: z.string(),
        qty: z.number().nonnegative("Quantity can't be negative"),
        rate: z.number().nonnegative("Rate can't be negative"),
      }),
    )
    .min(1, "Add at least one item"),
  discount: z.number().nonnegative("Discount can't be negative").default(0),
  notes: z.string().trim().max(500).default(""),
});
export type InvoiceInput = z.infer<typeof invoiceInputSchema>;
