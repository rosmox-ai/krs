"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { fieldErrors, formValues, ruleErrorState, type FormState } from "@/lib/forms";

import {
  priceEntriesInputSchema,
  priceListCreateInputSchema,
  priceListDetailsInputSchema,
  priceListRenewInputSchema,
} from "./schema";
import {
  createPriceList,
  deletePriceList,
  renewPriceList,
  savePriceListRates,
  updatePriceListDetails,
} from "./service";

export async function createPriceListAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireManager();
  const parsed = priceListCreateInputSchema.safeParse(formValues(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  let id: string;
  try {
    id = (await createPriceList(parsed.data, todayIso())).id;
  } catch (err) {
    return ruleErrorState(err);
  }
  redirect(`/admin/price-lists/${id}`);
}

export async function updatePriceListDetailsAction(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireManager();
  const parsed = priceListDetailsInputSchema.safeParse(formValues(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  try {
    await updatePriceListDetails(id, parsed.data);
  } catch (err) {
    return ruleErrorState(err);
  }
  refresh();
  return { ok: true, message: "Details saved" };
}

export async function savePriceListRatesAction(id: string, entries: unknown): Promise<FormState> {
  await requireManager();
  const parsed = priceEntriesInputSchema.safeParse(entries);
  if (!parsed.success) return { message: "Some rates are not valid numbers" };
  await savePriceListRates(id, parsed.data);
  refresh();
  return { ok: true, message: "Rates saved" };
}

export async function renewPriceListAction(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireManager();
  const parsed = priceListRenewInputSchema.safeParse(formValues(formData, ["roundRates"]));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  let newId: string;
  try {
    newId = (await renewPriceList(id, parsed.data)).id;
  } catch (err) {
    return ruleErrorState(err);
  }
  redirect(`/admin/price-lists/${newId}?renewed=1`);
}

export async function deletePriceListAction(id: string, customerId: string | null) {
  await requireManager();
  await deletePriceList(id);
  redirect(customerId ? `/admin/customers/${customerId}` : "/admin/price-lists");
}
