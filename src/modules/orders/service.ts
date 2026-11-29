import "server-only";

import { counterKey, nextSequence } from "@/lib/db/counters";
import type { IsoDate } from "@/lib/dates";
import { RuleError } from "@/lib/forms";
import { businessRepository } from "@/modules/business/repository";
import { getCatalog } from "@/modules/catalog/queries";
import { customerRepository, locationRepository } from "@/modules/customers/repository";
import type { SessionUser } from "@/modules/users/schema";

import { orderRepository } from "./repository";
import { canMoveTo, customerCanEdit, isOpen, isValidQty, mergeLines, ownerCanEdit } from "./rules";
import type { Order, OrderInput, OrderSource, OrderStatus } from "./schema";
import { orderStatusLabel } from "./status";

async function validate(input: OrderInput, opts: { today: IsoDate; allowPast: boolean }) {
  const [customer, location, { items }] = await Promise.all([
    customerRepository.findById(input.customerId),
    locationRepository.findById(input.locationId),
    getCatalog(),
  ]);
  if (!customer?.active) throw new RuleError("This customer can't take orders", "customerId");
  if (!location || location.customerId !== customer.id || !location.active) {
    throw new RuleError("Pick one of this customer's delivery locations", "locationId");
  }
  if (!opts.allowPast && input.deliveryDate < opts.today) {
    throw new RuleError("Delivery date can't be in the past", "deliveryDate");
  }

  const itemById = new Map(items.map((i) => [i.id, i]));
  const lines = mergeLines(input.lines);
  for (const line of lines) {
    const item = itemById.get(line.itemId);
    if (!item) throw new RuleError("An item in this order no longer exists", "lines");
    if (!isValidQty(line.qty, item.allowDecimal)) {
      throw new RuleError(`${item.name} is sold per ${item.unitSymbol}: use whole numbers`, "lines");
    }
  }
  if (lines.length === 0) throw new RuleError("Add at least one item", "lines");
  return lines;
}

export async function createOrder(
  input: OrderInput,
  by: SessionUser,
  source: OrderSource,
  today: IsoDate,
): Promise<Order> {
  const lines = await validate(input, { today, allowPast: by.role !== "client" });
  const business = await businessRepository.get();
  const seq = await nextSequence(counterKey.order);
  const now = new Date().toISOString();
  return orderRepository.create({
    number: `${business.orderPrefix}-${String(seq).padStart(4, "0")}`,
    customerId: input.customerId,
    locationId: input.locationId,
    deliveryDate: input.deliveryDate,
    status: "placed",
    source,
    notes: input.notes,
    placedByUserId: by.id,
    invoiceId: null,
    lines,
    statusHistory: [{ status: "placed", at: now, byUserId: by.id }],
  });
}

async function getOrder(id: string) {
  const order = await orderRepository.findById(id);
  if (!order) throw new RuleError("This order no longer exists");
  return order;
}

/** Customers may only touch their own orders. */
function assertOwnOrder(order: Order, by: SessionUser) {
  if (by.role === "client" && order.customerId !== by.customerId) {
    throw new RuleError("This order no longer exists");
  }
}

export async function updateOrder(id: string, input: OrderInput, by: SessionUser, today: IsoDate) {
  const order = await getOrder(id);
  assertOwnOrder(order, by);
  if (order.invoiceId) throw new RuleError("This order is already billed. Change the invoice instead.");
  const allowed = by.role === "client" ? customerCanEdit(order.status) : ownerCanEdit(order.status);
  if (!allowed) {
    throw new RuleError(
      by.role === "client"
        ? "This order is already confirmed. Call us to change it."
        : `A ${orderStatusLabel[order.status].toLowerCase()} order can't be changed`,
    );
  }
  // The customer account of an order never changes; the location may.
  const lines = await validate(
    { ...input, customerId: order.customerId },
    { today, allowPast: by.role !== "client" },
  );
  // A packed tick stays only if that item's quantity did not change.
  const before = new Map(order.lines.map((l) => [l.itemId, l]));
  return orderRepository.update(id, {
    locationId: input.locationId,
    deliveryDate: input.deliveryDate,
    notes: input.notes,
    lines: lines.map((l) => {
      const old = before.get(l.itemId);
      return old?.packed && old.qty === l.qty ? { ...l, packed: true } : l;
    }),
  });
}

export async function setOrderStatus(id: string, status: OrderStatus, by: SessionUser) {
  const order = await getOrder(id);
  if (status === "cancelled" && order.invoiceId) {
    throw new RuleError("This order is billed. Cancel its invoice first.");
  }
  if (!canMoveTo(order.status, status)) {
    throw new RuleError(
      `Can't change a ${orderStatusLabel[order.status].toLowerCase()} order to ${orderStatusLabel[status].toLowerCase()}`,
    );
  }
  return orderRepository.update(id, {
    status,
    statusHistory: [...order.statusHistory, { status, at: new Date().toISOString(), byUserId: by.id }],
  });
}

export async function cancelOwnOrder(id: string, by: SessionUser) {
  const order = await getOrder(id);
  assertOwnOrder(order, by);
  if (!customerCanEdit(order.status)) {
    throw new RuleError("This order is already confirmed. Call us to cancel it.");
  }
  return setOrderStatus(id, "cancelled", by);
}

/** Confirm every new order for a delivery date. Returns how many changed. */
export async function confirmAllNew(date: IsoDate, by: SessionUser) {
  const orders = await orderRepository.listByDeliveryDate(date);
  const fresh = orders.filter((o) => o.status === "placed");
  for (const o of fresh) await setOrderStatus(o.id, "confirmed", by);
  return fresh.length;
}

/**
 * Tick (or untick) items as packed on the daily sheet, for every open
 * order of a location on a date. Returns the orders that changed.
 */
export async function setLinesPacked(
  date: IsoDate,
  locationId: string,
  itemIds: string[] | "all",
  packed: boolean,
) {
  const orders = (await orderRepository.listByDeliveryDate(date)).filter(
    (o) => o.locationId === locationId && isOpen(o.status),
  );
  if (orders.length === 0) throw new RuleError("No open order for this location on this day");
  for (const order of orders) {
    const lines = order.lines.map((l) =>
      itemIds === "all" || itemIds.includes(l.itemId) ? { ...l, packed } : l,
    );
    await orderRepository.update(order.id, { lines });
  }
  return orders.length;
}

/** Mark the location's orders for the day as packed (after ticking). */
export async function markLocationPacked(date: IsoDate, locationId: string, by: SessionUser) {
  const orders = (await orderRepository.listByDeliveryDate(date)).filter(
    (o) => o.locationId === locationId && canMoveTo(o.status, "packed"),
  );
  for (const o of orders) await setOrderStatus(o.id, "packed", by);
  return orders.length;
}
