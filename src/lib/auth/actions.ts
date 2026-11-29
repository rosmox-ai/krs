"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { customerRepository } from "@/modules/customers/repository";
import type { User } from "@/modules/users/schema";
import { userRepository } from "@/modules/users/repository";

import { verifyPin } from "./pin";
import { endSession, startSession } from "./session";
import { homePathFor } from "./session-token";

export type LoginState = { error?: string; phone?: string };

const loginSchema = z.object({
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, "").slice(-10))
    .pipe(z.string().length(10, "Enter your 10-digit phone number")),
  pin: z.string().regex(/^\d{4}$/, "PIN is 4 digits"),
});

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    phone: formData.get("phone"),
    pin: formData.get("pin"),
  });
  const phone = String(formData.get("phone") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, phone };

  const user = await userRepository.findByPhone(parsed.data.phone);
  if (!user || !user.active || !verifyPin(parsed.data.pin, user.pinHash)) {
    return { error: "Phone number or PIN is not correct", phone };
  }

  if (!(await canSignIn(user))) {
    return { error: "This account is turned off. Please contact the supplier.", phone };
  }

  await startSession(user);
  redirect(homePathFor(user.role));
}

async function canSignIn(user: User) {
  if (!user.active) return false;
  if (user.role !== "client") return true;
  const customer = user.customerId ? await customerRepository.findById(user.customerId) : null;
  return Boolean(customer?.active);
}

export async function logout() {
  await endSession();
  redirect("/login");
}

export async function isDemoMode() {
  return process.env.DEMO_MODE !== "false";
}

/** One-tap sign-in for client demos. Disabled when DEMO_MODE=false. */
export async function demoLogin(userId: string) {
  if (!(await isDemoMode())) throw new Error("Demo sign-in is turned off");
  const user = await userRepository.findById(userId);
  if (!user || !(await canSignIn(user))) throw new Error("Demo user not available");
  await startSession(user);
  redirect(homePathFor(user.role));
}
