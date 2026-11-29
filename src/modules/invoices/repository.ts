import "server-only";

import { createJsonRepository } from "@/lib/db/json-repository";

import { invoiceSchema, type Invoice } from "./schema";

const repo = createJsonRepository<Invoice>("invoices", invoiceSchema, "inv");

export const invoiceRepository = {
  ...repo,
  async findByOrder(orderId: string) {
    const all = await repo.findMany();
    return all.find((i) => i.status === "issued" && i.orderIds.includes(orderId)) ?? null;
  },
  listByCustomer(customerId: string) {
    return repo.findMany({
      where: { customerId },
      orderBy: [
        { field: "date", direction: "desc" },
        { field: "number", direction: "desc" },
      ],
    });
  },
};
