import "server-only";

import { addDays, type IsoDate } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { RuleError } from "@/lib/forms";
import { businessRepository } from "@/modules/business/repository";
import { itemRepository } from "@/modules/catalog/repository";
import { customerRepository } from "@/modules/customers/repository";

import { priceListRepository } from "./repository";
import {
  adjustRate,
  findOverlap,
  pickPriceList,
  priceListStatus,
  suggestPriceListName,
  type PriceListStatus,
} from "./rules";
import type {
  PriceEntry,
  PriceList,
  PriceListCreateInput,
  PriceListDetailsInput,
  PriceListRenewInput,
} from "./schema";

export async function getPriceListFor(customerId: string, date: IsoDate) {
  const lists = await priceListRepository.listByCustomer(customerId);
  return pickPriceList(lists, customerId, date);
}

export type PriceListAlert = {
  list: PriceList;
  customerName: string;
  status: Extract<PriceListStatus, "expiring" | "expired">;
};

/**
 * Lists that need the owner's attention: about to expire, or expired with
 * no newer list for that customer to take over.
 */
export async function getPriceListAlerts(today: IsoDate): Promise<PriceListAlert[]> {
  const [business, lists, customers] = await Promise.all([
    businessRepository.get(),
    priceListRepository.findMany(),
    customerRepository.findMany(),
  ]);
  const customerById = new Map(customers.map((c) => [c.id, c]));

  const alerts: PriceListAlert[] = [];
  for (const list of lists) {
    if (!list.customerId) continue;
    const customer = customerById.get(list.customerId);
    if (customer && !customer.active) continue;
    const status = priceListStatus(list, today, business.priceExpiryWarningDays);
    if (status !== "expiring" && status !== "expired") continue;
    const replaced = lists.some(
      (other) =>
        other.id !== list.id &&
        other.customerId === list.customerId &&
        other.validFrom > list.validFrom,
    );
    if (replaced) continue;
    alerts.push({ list, customerName: customer?.name ?? "Unknown", status });
  }
  return alerts.sort((a, b) => ((a.list.validTo ?? "") < (b.list.validTo ?? "") ? -1 : 1));
}

function describe(list: PriceList) {
  return `"${list.name}" (${formatDate(list.validFrom)} – ${list.validTo ? formatDate(list.validTo) : "no end"})`;
}

async function assertNoOverlap(
  candidate: Pick<PriceList, "customerId" | "validFrom" | "validTo">,
  exceptIds: string[] = [],
) {
  const lists = await priceListRepository.findMany();
  const clash = findOverlap(lists, candidate, exceptIds);
  if (clash) {
    throw new RuleError(
      `These dates overlap ${describe(clash)}. Change the dates, or renew that list instead.`,
      "validFrom",
    );
  }
}

async function assertCustomer(customerId: string) {
  const customer = await customerRepository.findById(customerId);
  if (!customer) throw new RuleError("Pick a customer", "customerId");
  return customer;
}

export async function createPriceList(input: PriceListCreateInput, today: IsoDate) {
  await assertCustomer(input.customerId);
  await assertNoOverlap(input);

  let entries: PriceEntry[] = [];
  if (input.startFrom === "default") {
    const items = await itemRepository.listActive();
    entries = items.map((i) => ({ itemId: i.id, rate: i.defaultRate }));
  } else if (input.startFrom === "current") {
    const lists = await priceListRepository.listByCustomer(input.customerId);
    // The list in use today, or else the most recent one.
    const source = pickPriceList(lists, input.customerId, today) ?? lists[0];
    entries = source?.entries ?? [];
  }

  return priceListRepository.create({
    name: input.name || suggestPriceListName(input.validFrom, input.validTo),
    customerId: input.customerId,
    validFrom: input.validFrom,
    validTo: input.validTo,
    notes: input.notes,
    entries,
  });
}

export async function updatePriceListDetails(id: string, input: PriceListDetailsInput) {
  await assertCustomer(input.customerId);
  await assertNoOverlap(input, [id]);
  return priceListRepository.update(id, {
    ...input,
    name: input.name || suggestPriceListName(input.validFrom, input.validTo),
  });
}

export async function savePriceListRates(id: string, entries: PriceEntry[]) {
  const items = await itemRepository.findMany();
  const known = new Set(items.map((i) => i.id));
  const unique = new Map(entries.filter((e) => known.has(e.itemId)).map((e) => [e.itemId, e]));
  return priceListRepository.update(id, { entries: [...unique.values()] });
}

/**
 * Copy a list to a new period, optionally changing every rate by a
 * percentage. If the old list would still be running when the new one
 * starts, it is ended the day before.
 */
export async function renewPriceList(id: string, input: PriceListRenewInput) {
  const old = await priceListRepository.findById(id);
  if (!old?.customerId) throw new RuleError("This price list no longer exists");

  const endsOld = !old.validTo || old.validTo >= input.validFrom;
  if (endsOld && input.validFrom <= old.validFrom) {
    throw new RuleError(
      `The new list must start after ${formatDate(old.validFrom)}, when this one starts.`,
      "validFrom",
    );
  }
  const candidate = { customerId: old.customerId, validFrom: input.validFrom, validTo: input.validTo };
  await assertNoOverlap(candidate, [old.id]);

  if (endsOld) await priceListRepository.update(old.id, { validTo: addDays(input.validFrom, -1) });

  return priceListRepository.create({
    ...candidate,
    name: input.name || suggestPriceListName(input.validFrom, input.validTo),
    notes: "",
    entries: old.entries.map((e) => ({
      itemId: e.itemId,
      rate: adjustRate(e.rate, input.adjustPercent, input.roundRates),
    })),
  });
}

export async function deletePriceList(id: string) {
  await priceListRepository.delete(id);
}
