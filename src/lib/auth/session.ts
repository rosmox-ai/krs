import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { customerRepository } from "@/modules/customers/repository";
import { userRepository } from "@/modules/users/repository";
import type { SessionUser, UserRole } from "@/modules/users/schema";

import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession } from "./session-token";

/**
 * Data access layer for the signed-in user. Every page and server action
 * that touches data goes through getSessionUser() or requireRole(), which
 * re-checks the user against storage on each request.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Everything that depends on the user (and today's date) renders per request.
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const payload = await verifySession(token);
  if (!payload) return null;
  const user = await userRepository.findById(payload.userId);
  if (!user || !user.active) return null;
  if (user.role === "client") {
    // A hidden customer's logins stop working too.
    const customer = user.customerId ? await customerRepository.findById(user.customerId) : null;
    if (!customer?.active) return null;
  }
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    role: user.role,
    customerId: user.customerId,
  };
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/auth/signout");
  return user;
}

/** Owner and staff manage the business; clients only see their own account. */
export async function requireRole(...roles: UserRole[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect(user.role === "client" ? "/portal" : "/admin");
  return user;
}

export function requireManager() {
  return requireRole("owner", "staff");
}

export async function requireClient(): Promise<SessionUser & { customerId: string }> {
  const user = await requireRole("client");
  if (!user.customerId) redirect("/auth/signout");
  return user as SessionUser & { customerId: string };
}

export async function startSession(user: Pick<SessionUser, "id" | "role">) {
  const token = await signSession({ userId: user.id, role: user.role });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
