import "server-only";

import { createJsonRepository } from "@/lib/db/json-repository";

import { customerSchema, locationSchema, type Customer, type Location } from "./schema";

const customers = createJsonRepository<Customer>("customers", customerSchema, "cus");
const locations = createJsonRepository<Location>("locations", locationSchema, "loc");

export const customerRepository = {
  ...customers,
  listActive() {
    return customers.findMany({ where: { active: true }, orderBy: { field: "name" } });
  },
};

export const locationRepository = {
  ...locations,
  /** Active delivery locations of a customer. */
  listByCustomer(customerId: string) {
    return locations.findMany({
      where: { customerId, active: true },
      orderBy: { field: "name" },
    });
  },
  /** Every location of a customer, including hidden ones (for management). */
  listAllByCustomer(customerId: string) {
    return locations.findMany({
      where: { customerId },
      orderBy: [{ field: "active", direction: "desc" }, { field: "name" }],
    });
  },
};
