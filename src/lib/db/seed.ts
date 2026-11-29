import "server-only";

import business from "../../../data/seed/business.json";
import categories from "../../../data/seed/categories.json";
import counters from "../../../data/seed/counters.json";
import customers from "../../../data/seed/customers.json";
import invoices from "../../../data/seed/invoices.json";
import items from "../../../data/seed/items.json";
import locations from "../../../data/seed/locations.json";
import orders from "../../../data/seed/orders.json";
import payments from "../../../data/seed/payments.json";
import priceLists from "../../../data/seed/priceLists.json";
import units from "../../../data/seed/units.json";
import users from "../../../data/seed/users.json";

import { addDays, monthStart, todayIso } from "../dates";

/**
 * Seed files are bundled (static imports) so the demo works on any host.
 * Dates may be written relative to the day the store is loaded, so the demo
 * data never goes stale:
 *   "@today", "@today+2", "@today-1T18:20:00.000Z", "@monthStart"
 */
const rawSeed = {
  business,
  users,
  categories,
  units,
  items,
  customers,
  locations,
  priceLists,
  orders,
  invoices,
  payments,
  counters,
};

export type SeedData = Record<keyof typeof rawSeed, Record<string, unknown>[]>;

const TOKEN = /^@(today|monthStart)([+-]\d+)?(T.*)?$/;

function resolveTokens(value: unknown, today: string): unknown {
  if (typeof value === "string") {
    const m = TOKEN.exec(value);
    if (!m) return value;
    const base = m[1] === "today" ? today : monthStart(today);
    const date = addDays(base, m[2] ? Number(m[2]) : 0);
    return m[3] ? `${date}${m[3]}` : date;
  }
  if (Array.isArray(value)) return value.map((v) => resolveTokens(v, today));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, resolveTokens(v, today)]),
    );
  }
  return value;
}

export function buildSeed(): SeedData {
  return resolveTokens(structuredClone(rawSeed), todayIso()) as SeedData;
}
