import { z } from "zod";

import { entitySchema } from "@/lib/db/types";
import { moneyField, phoneField } from "@/lib/zod-fields";

export const billingTypes = ["cash", "credit"] as const;
export type BillingType = (typeof billingTypes)[number];

/** The account that is billed (a company, school, hotel…). */
export const customerSchema = entitySchema.extend({
  name: z.string().min(1),
  phone: z.string(),
  email: z.string(),
  address: z.string(),
  billingType: z.enum(billingTypes),
  /** Amount owed before using this app. */
  openingBalance: z.number(),
  notes: z.string(),
  active: z.boolean(),
});
export type Customer = z.infer<typeof customerSchema>;

/** A delivery point of a customer (branch, unit, campus…). */
export const locationSchema = entitySchema.extend({
  customerId: z.string(),
  name: z.string().min(1),
  address: z.string(),
  contactName: z.string(),
  phone: z.string(),
  /** Delivery route, used to group the daily sheet. */
  route: z.string(),
  active: z.boolean(),
});
export type Location = z.infer<typeof locationSchema>;

export const customerInputSchema = z.object({
  name: z.string().trim().min(1, "Enter the customer name").max(100),
  phone: phoneField,
  email: z.union([z.literal(""), z.email("Enter a valid email")]),
  address: z.string().trim().max(300),
  billingType: z.enum(billingTypes, { error: "Pick cash or credit" }),
  openingBalance: z.preprocess((v) => (v === "" ? "0" : v), moneyField("Enter an amount", { allowNegative: true })),
  notes: z.string().trim().max(500),
  active: z.boolean(),
});
export type CustomerInput = z.infer<typeof customerInputSchema>;

export const locationInputSchema = z.object({
  name: z.string().trim().min(1, "Enter a name, e.g. the branch or area").max(80),
  address: z.string().trim().max(300),
  contactName: z.string().trim().max(80),
  phone: phoneField,
  route: z.string().trim().max(40),
  active: z.boolean(),
});
export type LocationInput = z.infer<typeof locationInputSchema>;
