import "server-only";

import { createJsonRepository } from "@/lib/db/json-repository";

import { businessSchema, type Business } from "./schema";

const repo = createJsonRepository<Business>("business", businessSchema, "biz");

export const businessRepository = {
  ...repo,
  /** The prototype runs a single business. */
  async get(): Promise<Business> {
    const [first] = await repo.findMany({ limit: 1 });
    if (!first) throw new Error("Business settings are missing from the seed data");
    return first;
  },
};
