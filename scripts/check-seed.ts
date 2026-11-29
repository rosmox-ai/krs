/**
 * Validates every seed file against its schema: `pnpm seed:check`.
 * Relative date tokens ("@today+1") are replaced with a fixed date first.
 */
import fs from "node:fs";
import path from "node:path";

import type { z } from "zod";

import { businessSchema } from "../src/modules/business/schema";
import { categorySchema, itemSchema, unitSchema } from "../src/modules/catalog/schema";
import { customerSchema, locationSchema } from "../src/modules/customers/schema";
import { invoiceSchema } from "../src/modules/invoices/schema";
import { orderSchema } from "../src/modules/orders/schema";
import { paymentSchema } from "../src/modules/payments/schema";
import { priceListSchema } from "../src/modules/pricing/schema";
import { userSchema } from "../src/modules/users/schema";

const schemas: Record<string, z.ZodType> = {
  business: businessSchema,
  users: userSchema,
  categories: categorySchema,
  units: unitSchema,
  items: itemSchema,
  customers: customerSchema,
  locations: locationSchema,
  priceLists: priceListSchema,
  orders: orderSchema,
  invoices: invoiceSchema,
  payments: paymentSchema,
};

const dir = path.join(process.cwd(), "data", "seed");
let failed = false;
for (const [name, schema] of Object.entries(schemas)) {
  const raw = fs
    .readFileSync(path.join(dir, `${name}.json`), "utf8")
    .replace(/"@(today|monthStart)([+-]\d+)?(T[^"]*)?"/g, (_m, _b, _o, t) => `"2026-11-29${t ?? ""}"`);
  const rows = JSON.parse(raw) as unknown[];
  const ids = new Set<string>();
  rows.forEach((row, i) => {
    const res = schema.safeParse(row);
    if (!res.success) {
      failed = true;
      console.error(`✗ ${name}[${i}]`, res.error.issues);
    }
    const id = (row as { id: string }).id;
    if (ids.has(id)) {
      failed = true;
      console.error(`✗ ${name}: duplicate id ${id}`);
    }
    ids.add(id);
  });
  console.log(`${failed ? "…" : "✓"} ${name} (${rows.length})`);
}
process.exit(failed ? 1 : 0);
