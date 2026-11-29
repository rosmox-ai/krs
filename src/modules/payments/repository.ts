import "server-only";

import { createJsonRepository } from "@/lib/db/json-repository";

import { paymentSchema, type Payment } from "./schema";

const repo = createJsonRepository<Payment>("payments", paymentSchema, "pay");

export const paymentRepository = {
  ...repo,
  listByCustomer(customerId: string) {
    return repo.findMany({
      where: { customerId },
      orderBy: { field: "date", direction: "desc" },
    });
  },
};
