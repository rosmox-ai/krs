/**
 * Pure order rules, safe on the server and in the browser.
 */
import type { OrderLine, OrderStatus } from "./schema";

/** The normal path of an order. Cancelled is a side exit. */
export const orderFlow: OrderStatus[] = ["placed", "confirmed", "packed", "dispatched", "delivered"];

export function isOpen(status: OrderStatus) {
  return status !== "delivered" && status !== "cancelled";
}

/** Owner can move an open order forward (skipping steps is fine) or cancel it. */
export function canMoveTo(from: OrderStatus, to: OrderStatus) {
  if (!isOpen(from) || from === to) return false;
  if (to === "cancelled") return true;
  return orderFlow.indexOf(to) > orderFlow.indexOf(from);
}

/** Customers can change or cancel an order until the owner confirms it. */
export function customerCanEdit(status: OrderStatus) {
  return status === "placed";
}

export function ownerCanEdit(status: OrderStatus) {
  return isOpen(status);
}

/** One line per item; quantities of repeated items are added up. */
export function mergeLines(lines: OrderLine[]): OrderLine[] {
  const byItem = new Map<string, OrderLine>();
  for (const line of lines) {
    if (!(line.qty > 0)) continue;
    const existing = byItem.get(line.itemId);
    if (existing) existing.qty = Math.round((existing.qty + line.qty) * 1000) / 1000;
    else byItem.set(line.itemId, { ...line });
  }
  return [...byItem.values()];
}

/** Whole numbers only for units like pieces and bunches. */
export function isValidQty(qty: number, allowDecimal: boolean) {
  return Number.isFinite(qty) && qty > 0 && (allowDecimal || Number.isInteger(qty));
}
