import { z } from "zod";

import { entitySchema } from "@/lib/db/types";
import { moneyField } from "@/lib/zod-fields";

export const paymentModes = ["cash", "upi", "bank", "cheque"] as const;
export type PaymentMode = (typeof paymentModes)[number];

/** Money received from a customer. */
export const paymentSchema = entitySchema.extend({
  customerId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  amount: z.number().positive(),
  mode: z.enum(paymentModes),
  reference: z.string(),
  notes: z.string(),
  /** Set when the payment was taken with a cash invoice. */
  invoiceId: z.string().nullable().default(null),
});
export type Payment = z.infer<typeof paymentSchema>;

export const paymentModeLabel: Record<PaymentMode, string> = {
  cash: "Cash",
  upi: "UPI",
  bank: "Bank transfer",
  cheque: "Cheque",
};

export const paymentInputSchema = z.object({
  customerId: z.string().min(1, "Pick a customer"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  amount: moneyField("Enter the amount").refine((n) => n > 0, "Amount must be more than 0"),
  mode: z.enum(paymentModes, { error: "Pick how it was paid" }),
  reference: z.string().trim().max(80),
  notes: z.string().trim().max(300),
});
export type PaymentInput = z.infer<typeof paymentInputSchema>;
