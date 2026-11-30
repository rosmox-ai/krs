import "server-only";

import type { IsoDate } from "@/lib/dates";
import { getCatalog } from "@/modules/catalog/queries";
import { customerRepository, locationRepository } from "@/modules/customers/repository";
import { priceListRepository } from "@/modules/pricing/repository";
import { resolveRate } from "@/modules/pricing/rules";
import { getPriceListFor } from "@/modules/pricing/service";
import { userRepository } from "@/modules/users/repository";

import { orderRepository } from "./repository";
import type { Order, OrderStatus } from "./schema";

export type OrderSummary = Pick<
  Order,
  "id" | "number" | "deliveryDate" | "status" | "source" | "notes" | "createdAt"
> & {
  customerId: string;
  customerName: string;
  locationId: string;
  locationName: string;
  route: string;
  itemCount: number;
};

async function summarize(orders: Order[]): Promise<OrderSummary[]> {
  const [customers, locations] = await Promise.all([
    customerRepository.findMany(),
    locationRepository.findMany(),
  ]);
  const customerById = new Map(customers.map((c) => [c.id, c]));
  const locationById = new Map(locations.map((l) => [l.id, l]));
  return orders.map((o) => ({
    id: o.id,
    number: o.number,
    deliveryDate: o.deliveryDate,
    status: o.status,
    source: o.source,
    notes: o.notes,
    createdAt: o.createdAt,
    customerId: o.customerId,
    customerName: customerById.get(o.customerId)?.name ?? "Unknown customer",
    locationId: o.locationId,
    locationName: locationById.get(o.locationId)?.name ?? "Unknown location",
    route: locationById.get(o.locationId)?.route ?? "",
    itemCount: o.lines.length,
  }));
}

export async function listOrderSummariesForDate(date: IsoDate) {
  return summarize(await orderRepository.listByDeliveryDate(date));
}

export async function listOrderSummariesForCustomer(customerId: string, limit?: number) {
  return summarize(await orderRepository.listByCustomer(customerId, limit));
}

/** Orders for the owner's inbox. */
export async function listOrderSummaries(filter: { date?: IsoDate; status?: OrderStatus }) {
  const orders = filter.date
    ? await orderRepository.listByDeliveryDate(filter.date)
    : await orderRepository.findMany({ orderBy: { field: "number", direction: "desc" } });
  return summarize(filter.status ? orders.filter((o) => o.status === filter.status) : orders);
}

export type OrderDetailLine = {
  itemId: string;
  name: string;
  unit: string;
  qty: number;
  rate: number;
  amount: number;
};

export async function getOrderDetail(id: string) {
  const order = await orderRepository.findById(id);
  if (!order) return null;
  const [customer, location, { items }, priceList, users] = await Promise.all([
    customerRepository.findById(order.customerId),
    locationRepository.findById(order.locationId),
    getCatalog(),
    getPriceListFor(order.customerId, order.deliveryDate),
    userRepository.findMany(),
  ]);
  const itemById = new Map(items.map((i) => [i.id, i]));
  const userName = new Map(users.map((u) => [u.id, u.name]));

  const lines: OrderDetailLine[] = order.lines.map((l) => {
    const item = itemById.get(l.itemId);
    const rate = item ? resolveRate(item, priceList).rate : 0;
    return {
      itemId: l.itemId,
      name: item?.name ?? "Removed item",
      unit: item?.unitSymbol ?? "",
      qty: l.qty,
      rate,
      amount: Math.round(rate * l.qty * 100) / 100,
    };
  });

  return {
    order,
    customer,
    location,
    lines,
    estimatedTotal: lines.reduce((sum, l) => sum + l.amount, 0),
    placedBy: userName.get(order.placedByUserId) ?? "Unknown",
    history: order.statusHistory.map((h) => ({ ...h, by: userName.get(h.byUserId) ?? "Unknown" })),
  };
}

/** The latest order for a location, used for "Repeat last order". */
export async function getLastOrderForLocation(locationId: string) {
  const orders = await orderRepository.findMany({
    where: { locationId },
    orderBy: [
      { field: "deliveryDate", direction: "desc" },
      { field: "number", direction: "desc" },
    ],
  });
  return orders.find((o) => o.status !== "cancelled") ?? null;
}

/**
 * Everything the order builder needs. Pass a customer id for the portal
 * (only that customer's data, and no rates or price lists), or nothing for
 * the owner (all customers).
 */
export async function getOrderBuilderData(opts: { customerId?: string; includeItemIds?: string[] } = {}) {
  const [catalog, customers, locations, lists, orders] = await Promise.all([
    getCatalog(),
    opts.customerId
      ? customerRepository.findById(opts.customerId).then((c) => (c?.active ? [c] : []))
      : customerRepository.listActive(),
    locationRepository.findMany({ where: { active: true }, orderBy: { field: "name" } }),
    opts.customerId ? priceListRepository.listByCustomer(opts.customerId) : priceListRepository.findMany(),
    opts.customerId
      ? orderRepository.listByCustomer(opts.customerId)
      : orderRepository.findMany({ orderBy: { field: "number", direction: "desc" } }),
  ]);

  const keep = new Set(opts.includeItemIds ?? []);
  // Customers never see rates, so the portal gets none (not even hidden).
  const items = catalog.items
    .filter((i) => i.active || keep.has(i.id))
    .map((i) => (opts.customerId ? { ...i, defaultRate: 0 } : i));
  const customerIds = new Set(customers.map((c) => c.id));

  const lastOrders: Record<string, { itemId: string; qty: number }[]> = {};
  for (const o of [...orders].sort((a, b) =>
    a.deliveryDate === b.deliveryDate ? (a.number < b.number ? 1 : -1) : a.deliveryDate < b.deliveryDate ? 1 : -1,
  )) {
    if (o.status !== "cancelled" && !lastOrders[o.locationId]) {
      lastOrders[o.locationId] = o.lines.map((l) => ({ itemId: l.itemId, qty: l.qty }));
    }
  }

  return {
    items,
    categories: catalog.categories,
    priceLists: opts.customerId ? [] : lists.filter((l) => l.customerId && customerIds.has(l.customerId)),
    customers: customers.map((c) => ({
      id: c.id,
      name: c.name,
      locations: locations.filter((l) => l.customerId === c.id).map((l) => ({ id: l.id, name: l.name })),
    })),
    lastOrders,
    openOrders: orders
      .filter((o) => o.status !== "cancelled" && o.status !== "delivered" && customerIds.has(o.customerId))
      .map((o) => ({ id: o.id, number: o.number, locationId: o.locationId, deliveryDate: o.deliveryDate })),
  };
}
