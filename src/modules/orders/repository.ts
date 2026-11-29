import "server-only";

import { createJsonRepository } from "@/lib/db/json-repository";
import type { IsoDate } from "@/lib/dates";

import { orderSchema, type Order } from "./schema";

const repo = createJsonRepository<Order>("orders", orderSchema, "ord");

export const orderRepository = {
  ...repo,
  listByDeliveryDate(deliveryDate: IsoDate) {
    return repo.findMany({ where: { deliveryDate }, orderBy: { field: "number" } });
  },
  listByCustomer(customerId: string, limit?: number) {
    return repo.findMany({
      where: { customerId },
      orderBy: [
        { field: "deliveryDate", direction: "desc" },
        { field: "number", direction: "desc" },
      ],
      limit,
    });
  },
};
