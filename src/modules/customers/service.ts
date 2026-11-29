import "server-only";

import { RuleError } from "@/lib/forms";

import { customerRepository, locationRepository } from "./repository";
import type { CustomerInput, LocationInput } from "./schema";

async function assertUniqueName(name: string, exceptId?: string) {
  const all = await customerRepository.findMany();
  if (all.some((c) => c.id !== exceptId && c.name.toLowerCase() === name.toLowerCase())) {
    throw new RuleError("A customer with this name already exists", "name");
  }
}

export async function createCustomer(input: CustomerInput, firstLocation?: LocationInput) {
  await assertUniqueName(input.name);
  const customer = await customerRepository.create(input);
  // Every customer needs somewhere to deliver; default to one location.
  await locationRepository.create({
    ...(firstLocation ?? {
      name: "Main",
      address: input.address,
      contactName: "",
      phone: input.phone,
      route: "",
      active: true,
    }),
    customerId: customer.id,
  });
  return customer;
}

export async function updateCustomer(id: string, input: CustomerInput) {
  await assertUniqueName(input.name, id);
  return customerRepository.update(id, input);
}

async function assertUniqueLocation(customerId: string, name: string, exceptId?: string) {
  const all = await locationRepository.listAllByCustomer(customerId);
  if (all.some((l) => l.id !== exceptId && l.name.toLowerCase() === name.toLowerCase())) {
    throw new RuleError("This customer already has a location with this name", "name");
  }
  return all;
}

export async function saveLocation(customerId: string, locationId: string | null, input: LocationInput) {
  const all = await assertUniqueLocation(customerId, input.name, locationId ?? undefined);
  if (!locationId) return locationRepository.create({ ...input, customerId });

  const current = all.find((l) => l.id === locationId);
  if (!current) throw new RuleError("This location no longer exists");
  if (!input.active && current.active && all.filter((l) => l.active).length === 1) {
    throw new RuleError("Keep at least one active location", "active");
  }
  return locationRepository.update(locationId, input);
}
