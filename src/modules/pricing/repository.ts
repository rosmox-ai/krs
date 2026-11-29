import "server-only";

import { createJsonRepository } from "@/lib/db/json-repository";

import { priceListSchema, type PriceList } from "./schema";

const repo = createJsonRepository<PriceList>("priceLists", priceListSchema, "prl");

export const priceListRepository = {
  ...repo,
  listByCustomer(customerId: string) {
    return repo.findMany({
      where: { customerId },
      orderBy: { field: "validFrom", direction: "desc" },
    });
  },
};
