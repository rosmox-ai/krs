import { z } from "zod";

import { entitySchema } from "@/lib/db/types";

export const userRoles = ["owner", "staff", "client"] as const;
export type UserRole = (typeof userRoles)[number];

export const userSchema = entitySchema.extend({
  name: z.string().min(1),
  phone: z.string().regex(/^\d{10}$/, "Enter a 10-digit phone number"),
  pinHash: z.string(),
  role: z.enum(userRoles),
  /** Set for client users: the customer account they order for. */
  customerId: z.string().nullable(),
  active: z.boolean(),
});

export type User = z.infer<typeof userSchema>;
/** What the app passes around after sign-in; never includes the PIN hash. */
export type SessionUser = Pick<User, "id" | "name" | "phone" | "role" | "customerId">;

export const pinField = z.string().trim().regex(/^\d{4}$/, "PIN must be 4 digits");

export const customerLoginInputSchema = z.object({
  name: z.string().trim().min(1, "Enter the person's name").max(80),
  phone: z.string().trim().regex(/^\d{10}$/, "Enter a 10-digit phone number"),
  pin: pinField,
});
