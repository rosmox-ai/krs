import "server-only";

import type { IsoDate } from "@/lib/dates";
import { businessRepository } from "@/modules/business/repository";
import { getCatalog } from "@/modules/catalog/queries";
import { customerRepository } from "@/modules/customers/repository";

import { priceListRepository } from "./repository";
import { customerPricing, daysLeft, priceListStatus, type PriceListStatus } from "./rules";
import type { PriceList } from "./schema";

export type PriceListSummary = {
  id: string;
  name: string;
  customerId: string | null;
  customerName: string;
  validFrom: IsoDate;
  validTo: IsoDate | null;
  itemCount: number;
  status: PriceListStatus;
  daysLeft: number | null;
  /** Expiring or expired, with no newer list to take over. */
  needsAttention: boolean;
};

export async function listPriceListSummaries(today: IsoDate): Promise<PriceListSummary[]> {
  const [business, lists, customers] = await Promise.all([
    businessRepository.get(),
    priceListRepository.findMany({ orderBy: { field: "validFrom", direction: "desc" } }),
    customerRepository.findMany(),
  ]);
  const customerById = new Map(customers.map((c) => [c.id, c]));

  return lists.map((list) => {
    const status = priceListStatus(list, today, business.priceExpiryWarningDays);
    const replaced = lists.some(
      (o) => o.id !== list.id && o.customerId === list.customerId && o.validFrom > list.validFrom,
    );
    const customer = list.customerId ? customerById.get(list.customerId) : undefined;
    return {
      id: list.id,
      name: list.name,
      customerId: list.customerId,
      customerName: customer?.name ?? "All customers",
      validFrom: list.validFrom,
      validTo: list.validTo,
      itemCount: list.entries.length,
      status,
      daysLeft: daysLeft(list, today),
      needsAttention:
        (status === "expiring" || status === "expired") && !replaced && customer?.active !== false,
    };
  });
}

export async function getPriceListDetail(id: string, today: IsoDate) {
  const list = await priceListRepository.findById(id);
  if (!list) return null;
  const [business, customer, catalog, siblings] = await Promise.all([
    businessRepository.get(),
    list.customerId ? customerRepository.findById(list.customerId) : null,
    getCatalog(),
    list.customerId ? priceListRepository.listByCustomer(list.customerId) : Promise.resolve([] as PriceList[]),
  ]);
  const status = priceListStatus(list, today, business.priceExpiryWarningDays);
  const newer = siblings.find((s) => s.id !== list.id && s.validFrom > list.validFrom) ?? null;
  return { list, customer, status, daysLeft: daysLeft(list, today), newer, ...catalog };
}

/** Price state for every customer, keyed by customer id. */
export async function getCustomerPricingMap(today: IsoDate) {
  const [business, lists] = await Promise.all([businessRepository.get(), priceListRepository.findMany()]);
  return (customerId: string) =>
    customerPricing(lists, customerId, today, business.priceExpiryWarningDays);
}
