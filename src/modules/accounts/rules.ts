/**
 * What a customer owes: opening balance + every issued invoice − every
 * payment. Pure, so the same rule works for one customer or all.
 */
import type { IsoDate } from "@/lib/dates";

export type LedgerEntry = {
  date: IsoDate;
  kind: "opening" | "invoice" | "payment";
  refId: string | null;
  label: string;
  /** Adds to what is owed. */
  debit: number;
  /** Reduces what is owed. */
  credit: number;
};

export type LedgerRow = LedgerEntry & { balance: number };

const order = { opening: 0, invoice: 1, payment: 2 } as const;

/** Entries in date order with a running balance. */
export function runningLedger(entries: LedgerEntry[]): LedgerRow[] {
  let balance = 0;
  return [...entries]
    .sort((a, b) => (a.date === b.date ? order[a.kind] - order[b.kind] : a.date < b.date ? -1 : 1))
    .map((e) => {
      balance = Math.round((balance + e.debit - e.credit) * 100) / 100;
      return { ...e, balance };
    });
}

export function balanceOf(entries: LedgerEntry[]) {
  return Math.round(entries.reduce((s, e) => s + e.debit - e.credit, 0) * 100) / 100;
}
