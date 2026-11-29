/**
 * Pure pricing rules, safe to use on the server and in the browser.
 */
import { daysBetween, monthLabel, type IsoDate } from "@/lib/dates";

import type { PriceList } from "./schema";

export type PriceListStatus = "upcoming" | "active" | "expiring" | "expired";

export function priceListStatus(
  list: Pick<PriceList, "validFrom" | "validTo">,
  today: IsoDate,
  warningDays: number,
): PriceListStatus {
  if (today < list.validFrom) return "upcoming";
  if (list.validTo && today > list.validTo) return "expired";
  if (list.validTo && daysBetween(today, list.validTo) <= warningDays) return "expiring";
  return "active";
}

/** Days left including today (0 = expires today), or null when open-ended. */
export function daysLeft(list: Pick<PriceList, "validTo">, today: IsoDate): number | null {
  return list.validTo ? daysBetween(today, list.validTo) : null;
}

export function coversDate(list: Pick<PriceList, "validFrom" | "validTo">, date: IsoDate) {
  return date >= list.validFrom && (!list.validTo || date <= list.validTo);
}

/**
 * The list that applies to a customer on a date. If periods overlap, the
 * one that started most recently wins.
 */
export function pickPriceList<T extends PriceList>(
  lists: T[],
  customerId: string,
  date: IsoDate,
): T | null {
  return (
    lists
      .filter((l) => l.customerId === customerId && coversDate(l, date))
      .sort((a, b) => (a.validFrom < b.validFrom ? 1 : -1))[0] ?? null
  );
}

export type ResolvedRate = {
  rate: number;
  source: "price-list" | "default";
  priceListId: string | null;
};

export function resolveRate(
  item: { id: string; defaultRate: number },
  list: PriceList | null,
): ResolvedRate {
  const entry = list?.entries.find((e) => e.itemId === item.id);
  if (list && entry) return { rate: entry.rate, source: "price-list", priceListId: list.id };
  return { rate: item.defaultRate, source: "default", priceListId: null };
}

function rangesOverlap(
  a: Pick<PriceList, "validFrom" | "validTo">,
  b: Pick<PriceList, "validFrom" | "validTo">,
) {
  const aEnd = a.validTo ?? "9999-12-31";
  const bEnd = b.validTo ?? "9999-12-31";
  return a.validFrom <= bEnd && b.validFrom <= aEnd;
}

/** Another list of the same customer whose dates overlap the candidate. */
export function findOverlap<T extends PriceList>(
  lists: T[],
  candidate: Pick<PriceList, "customerId" | "validFrom" | "validTo">,
  exceptIds: string[] = [],
): T | null {
  return (
    lists.find(
      (l) =>
        !exceptIds.includes(l.id) &&
        l.customerId === candidate.customerId &&
        rangesOverlap(l, candidate),
    ) ?? null
  );
}

/** "Dec 2026 – Feb 2027", or "From Dec 2026" when open-ended. */
export function suggestPriceListName(validFrom: IsoDate, validTo: IsoDate | null) {
  if (!validTo) return `From ${monthLabel(validFrom)}`;
  const from = monthLabel(validFrom);
  const to = monthLabel(validTo);
  return from === to ? from : `${from} – ${to}`;
}

/** Raise or lower a rate by a percentage, optionally to whole rupees. */
export function adjustRate(rate: number, percent: number, roundToWhole: boolean) {
  const next = rate * (1 + percent / 100);
  return roundToWhole ? Math.round(next) : Math.round(next * 100) / 100;
}

export type CustomerPricing = {
  status: PriceListStatus | "none";
  list: PriceList | null;
  /** A later list that is already set up. */
  next: PriceList | null;
};

/** How a customer is priced today: by which list, and its state. */
export function customerPricing(
  lists: PriceList[],
  customerId: string,
  today: IsoDate,
  warningDays: number,
): CustomerPricing {
  const own = lists
    .filter((l) => l.customerId === customerId)
    .sort((a, b) => (a.validFrom < b.validFrom ? 1 : -1));
  const current = pickPriceList(own, customerId, today);
  const next =
    [...own].reverse().find((l) => l.validFrom > today && l.id !== current?.id) ?? null;
  if (current) {
    const status = priceListStatus(current, today, warningDays);
    // An expiring list that already has a follow-up needs no attention.
    return { status: status === "expiring" && next ? "active" : status, list: current, next };
  }
  if (next) return { status: "upcoming", list: next, next };
  const latest = own[0] ?? null;
  return { status: latest ? "expired" : "none", list: latest, next: null };
}
