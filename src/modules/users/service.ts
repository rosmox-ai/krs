import "server-only";

import { hashPin } from "@/lib/auth/pin";
import { RuleError } from "@/lib/forms";

import { userRepository } from "./repository";

/** Logins customers use to order on the portal. */
export async function listCustomerLogins(customerId: string) {
  const users = await userRepository.findMany({ where: { customerId, role: "client" }, orderBy: { field: "name" } });
  return users.map((u) => ({
    id: u.id,
    name: u.name,
    phone: u.phone,
    role: u.role,
    customerId: u.customerId,
    active: u.active,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  }));
}

export async function addCustomerLogin(customerId: string, input: { name: string; phone: string; pin: string }) {
  if (await userRepository.findByPhone(input.phone)) {
    throw new RuleError("This phone number already has a login", "phone");
  }
  return userRepository.create({
    name: input.name,
    phone: input.phone,
    pinHash: hashPin(input.pin),
    role: "client",
    customerId,
    active: true,
  });
}

async function getLogin(customerId: string, userId: string) {
  const user = await userRepository.findById(userId);
  if (!user || user.customerId !== customerId || user.role !== "client") {
    throw new RuleError("Login not found");
  }
  return user;
}

export async function resetCustomerPin(customerId: string, userId: string, pin: string) {
  await getLogin(customerId, userId);
  await userRepository.update(userId, { pinHash: hashPin(pin) });
}

export async function setCustomerLoginActive(customerId: string, userId: string, active: boolean) {
  await getLogin(customerId, userId);
  await userRepository.update(userId, { active });
}
