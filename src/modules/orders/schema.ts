import { z } from "zod";

import { entitySchema } from "@/lib/db/types";

export const orderStatuses = [
  "placed",
  "confirmed",
  "packed",
  "dispatched",
  "delivered",
  "cancelled",
] as const;
export type OrderStatus = (typeof orderStatuses)[number];

/** Where the order came from. */
export const orderSources = ["client", "owner", "whatsapp"] as const;
export type OrderSource = (typeof orderSources)[number];

export const orderLineSchema = z.object({
  itemId: z.string(),
  qty: z.number().positive(),
  note: z.string().optional(),
  /** Ticked on the daily order sheet when this line is packed. */
  packed: z.boolean().optional(),
});
export type OrderLine = z.infer<typeof orderLineSchema>;

export const orderSchema = entitySchema.extend({
  number: z.string(),
  customerId: z.string(),
  locationId: z.string(),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(orderStatuses),
  source: z.enum(orderSources),
  notes: z.string(),
  placedByUserId: z.string(),
  lines: z.array(orderLineSchema).min(1, "Add at least one item"),
  /** The invoice that billed this order, if any. */
  invoiceId: z.string().nullable().default(null),
  statusHistory: z.array(
    z.object({ status: z.enum(orderStatuses), at: z.string(), byUserId: z.string() }),
  ),
});
export type Order = z.infer<typeof orderSchema>;

/** What the order builder sends (customer or owner). */
export const orderInputSchema = z.object({
  customerId: z.string().min(1, "Pick a customer"),
  locationId: z.string().min(1, "Pick a delivery location"),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a delivery date"),
  notes: z.string().trim().max(500).default(""),
  lines: z
    .array(z.object({ itemId: z.string(), qty: z.number().positive("Quantity must be more than 0") }))
    .min(1, "Add at least one item"),
});
export type OrderInput = z.infer<typeof orderInputSchema>;
