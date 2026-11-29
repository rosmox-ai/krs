import "server-only";

import { store } from "./json-store";

/** Names of the sequences in use. */
export const counterKey = {
  order: "order",
  invoice: (financialYear: string) => `invoice:${financialYear}`,
} as const;

type CounterRow = { id: string; value: number };

/**
 * Next number in a named sequence (order numbers, invoice numbers per
 * financial year). A database version would use a sequence or a row lock.
 */
export async function nextSequence(key: string): Promise<number> {
  const rows = store.all("counters") as unknown as CounterRow[];
  const current = rows.find((r) => r.id === key)?.value ?? 0;
  const next = current + 1;
  const updated = rows.some((r) => r.id === key)
    ? rows.map((r) => (r.id === key ? { ...r, value: next } : r))
    : [...rows, { id: key, value: next }];
  store.replace("counters", updated);
  return next;
}

export async function peekSequence(key: string): Promise<number> {
  const rows = store.all("counters") as unknown as CounterRow[];
  return rows.find((r) => r.id === key)?.value ?? 0;
}

/** Set the last used number (e.g. to continue from an old system). */
export async function setSequence(key: string, value: number) {
  const rows = store.all("counters") as unknown as CounterRow[];
  const updated = rows.some((r) => r.id === key)
    ? rows.map((r) => (r.id === key ? { ...r, value } : r))
    : [...rows, { id: key, value }];
  store.replace("counters", updated);
}
