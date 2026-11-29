import "server-only";

import type { IsoDate } from "@/lib/dates";
import { businessRepository } from "@/modules/business/repository";
import { getCatalog } from "@/modules/catalog/queries";
import { customerRepository, locationRepository } from "@/modules/customers/repository";
import { orderRepository } from "@/modules/orders/repository";
import { paymentRepository } from "@/modules/payments/repository";
import { priceListRepository } from "@/modules/pricing/repository";

import { invoiceRepository } from "./repository";
import type { Invoice } from "./schema";

export type InvoiceSummary = Pick<
  Invoice,
  "id" | "number" | "date" | "deliveryDate" | "paymentType" | "total" | "status" | "paymentId"
> & { customerId: string; customerName: string; locationName: string; itemCount: number };

export async function listInvoiceSummaries(filter: { customerId?: string } = {}): Promise<InvoiceSummary[]> {
  const [invoices, customers, locations] = await Promise.all([
    filter.customerId
      ? invoiceRepository.listByCustomer(filter.customerId)
      : invoiceRepository.findMany({
          orderBy: [
            { field: "date", direction: "desc" },
            { field: "number", direction: "desc" },
          ],
        }),
    customerRepository.findMany(),
    locationRepository.findMany(),
  ]);
  const customerName = new Map(customers.map((c) => [c.id, c.name]));
  const locationName = new Map(locations.map((l) => [l.id, l.name]));
  return invoices.map((i) => ({
    id: i.id,
    number: i.number,
    date: i.date,
    deliveryDate: i.deliveryDate,
    paymentType: i.paymentType,
    total: i.total,
    status: i.status,
    paymentId: i.paymentId,
    customerId: i.customerId,
    customerName: customerName.get(i.customerId) ?? "Unknown",
    locationName: locationName.get(i.locationId) ?? "Unknown",
    itemCount: i.lines.length,
  }));
}

export type BillableGroup = {
  key: string;
  customerId: string;
  customerName: string;
  locationId: string;
  locationName: string;
  deliveryDate: IsoDate;
  orderIds: string[];
  orderNumbers: string[];
  itemCount: number;
  allDelivered: boolean;
};

/** Orders not billed yet, one group per location and delivery day. */
export async function listBillableGroups(): Promise<BillableGroup[]> {
  const [orders, customers, locations] = await Promise.all([
    orderRepository.findMany({ orderBy: { field: "deliveryDate", direction: "desc" } }),
    customerRepository.findMany(),
    locationRepository.findMany(),
  ]);
  const customerName = new Map(customers.map((c) => [c.id, c.name]));
  const locationName = new Map(locations.map((l) => [l.id, l.name]));
  const groups = new Map<string, BillableGroup>();
  for (const o of orders) {
    if (o.status === "cancelled" || o.invoiceId) continue;
    const key = `${o.locationId}|${o.deliveryDate}`;
    const g = groups.get(key) ?? {
      key,
      customerId: o.customerId,
      customerName: customerName.get(o.customerId) ?? "Unknown",
      locationId: o.locationId,
      locationName: locationName.get(o.locationId) ?? "Unknown",
      deliveryDate: o.deliveryDate,
      orderIds: [],
      orderNumbers: [],
      itemCount: 0,
      allDelivered: true,
    };
    g.orderIds.push(o.id);
    g.orderNumbers.push(o.number);
    g.itemCount += o.lines.length;
    g.allDelivered &&= o.status === "delivered";
    groups.set(key, g);
  }
  return [...groups.values()];
}

/** Everything the printed invoice shows. */
export async function getInvoiceDocument(id: string) {
  const invoice = await invoiceRepository.findById(id);
  if (!invoice) return null;
  const [business, customer, location, payment, orders] = await Promise.all([
    businessRepository.get(),
    customerRepository.findById(invoice.customerId),
    locationRepository.findById(invoice.locationId),
    invoice.paymentId ? paymentRepository.findById(invoice.paymentId) : null,
    Promise.all(invoice.orderIds.map((oid) => orderRepository.findById(oid))),
  ]);
  return {
    invoice,
    business,
    customer,
    location,
    payment,
    orders: orders.filter((o) => o !== null).map((o) => ({ id: o.id, number: o.number })),
  };
}

export type InvoiceDocument = NonNullable<Awaited<ReturnType<typeof getInvoiceDocument>>>;

/** Data the invoice editor needs for one customer. */
export async function getInvoiceEditorData(customerId: string) {
  const [customer, locations, catalog, priceLists] = await Promise.all([
    customerRepository.findById(customerId),
    locationRepository.listAllByCustomer(customerId),
    getCatalog(),
    priceListRepository.listByCustomer(customerId),
  ]);
  return { customer, locations: locations.map((l) => ({ id: l.id, name: l.name })), items: catalog.items, priceLists };
}
