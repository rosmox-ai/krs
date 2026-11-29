import "server-only";

import type { IsoDate } from "@/lib/dates";
import type { CustomerPricing } from "@/modules/pricing/rules";
import { getCustomerPricingMap, listPriceListSummaries } from "@/modules/pricing/queries";
import { listCustomerLogins } from "@/modules/users/service";

import { customerRepository, locationRepository } from "./repository";
import type { BillingType } from "./schema";

export type CustomerSummary = {
  id: string;
  name: string;
  phone: string;
  billingType: BillingType;
  active: boolean;
  locationNames: string[];
  pricing: Pick<CustomerPricing, "status"> & { validTo: IsoDate | null };
};

export async function listCustomerSummaries(today: IsoDate): Promise<CustomerSummary[]> {
  const [customers, locations, pricingFor] = await Promise.all([
    customerRepository.findMany({ orderBy: { field: "name" } }),
    locationRepository.findMany({ where: { active: true }, orderBy: { field: "name" } }),
    getCustomerPricingMap(today),
  ]);
  return customers.map((c) => {
    const pricing = pricingFor(c.id);
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      billingType: c.billingType,
      active: c.active,
      locationNames: locations.filter((l) => l.customerId === c.id).map((l) => l.name),
      pricing: { status: pricing.status, validTo: pricing.list?.validTo ?? null },
    };
  });
}

export async function getCustomerDetail(id: string, today: IsoDate) {
  const customer = await customerRepository.findById(id);
  if (!customer) return null;
  const [locations, priceLists, logins, pricingFor] = await Promise.all([
    locationRepository.listAllByCustomer(id),
    listPriceListSummaries(today),
    listCustomerLogins(id),
    getCustomerPricingMap(today),
  ]);
  return {
    customer,
    locations,
    priceLists: priceLists.filter((p) => p.customerId === id),
    logins,
    pricing: pricingFor(id),
  };
}
