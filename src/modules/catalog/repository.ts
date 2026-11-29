import "server-only";

import { createJsonRepository } from "@/lib/db/json-repository";

import {
  categorySchema,
  itemSchema,
  unitSchema,
  type Category,
  type Item,
  type Unit,
} from "./schema";

export const categoryRepository = createJsonRepository<Category>(
  "categories",
  categorySchema,
  "cat",
);

export const unitRepository = createJsonRepository<Unit>("units", unitSchema, "unit");

const items = createJsonRepository<Item>("items", itemSchema, "itm");

export const itemRepository = {
  ...items,
  listActive() {
    return items.findMany({ where: { active: true }, orderBy: { field: "sortOrder" } });
  },
};
