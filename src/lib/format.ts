import type { IsoDate } from "./dates";

const LOCALE = "en-IN";

const moneyFmt = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const moneyShortFmt = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const qtyFmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 3 });

/** ₹1,00,000.00 */
export function formatMoney(value: number): string {
  return moneyFmt.format(value);
}

/** ₹1,00,000 */
export function formatMoneyShort(value: number): string {
  return moneyShortFmt.format(value);
}

export function formatQty(value: number): string {
  return qtyFmt.format(value);
}

/** 29-11-2026 */
export function formatDate(date: IsoDate): string {
  const [y, m, d] = date.slice(0, 10).split("-");
  return `${d}-${m}-${y}`;
}

/** 29 Nov */
export function formatDateShort(date: IsoDate): string {
  return new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** Sun, 29 Nov */
export function formatDay(date: IsoDate): string {
  return new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString(LOCALE, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
