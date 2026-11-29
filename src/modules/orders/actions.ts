"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { requireClient, requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { fieldErrors, ruleErrorState, type FormState } from "@/lib/forms";
import { addItemAlias } from "@/modules/catalog/service";

import { orderInputSchema, orderStatuses, type OrderStatus } from "./schema";
import {
  cancelOwnOrder,
  confirmAllNew,
  createOrder,
  markLocationPacked,
  setLinesPacked,
  setOrderStatus,
  updateOrder,
} from "./service";

/** Customer places an order for one of their locations. */
export async function placeOrderAction(input: unknown): Promise<FormState> {
  const user = await requireClient();
  const parsed = orderInputSchema.safeParse({ ...(input as object), customerId: user.customerId });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: parsed.error.issues[0]?.message };
  let id: string;
  try {
    id = (await createOrder(parsed.data, user, "client", todayIso())).id;
  } catch (err) {
    return ruleErrorState(err);
  }
  redirect(`/portal/orders/${id}?placed=1`);
}

export async function updateOwnOrderAction(orderId: string, input: unknown): Promise<FormState> {
  const user = await requireClient();
  const parsed = orderInputSchema.safeParse({ ...(input as object), customerId: user.customerId });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: parsed.error.issues[0]?.message };
  try {
    await updateOrder(orderId, parsed.data, user, todayIso());
  } catch (err) {
    return ruleErrorState(err);
  }
  redirect(`/portal/orders/${orderId}?saved=1`);
}

export async function cancelOwnOrderAction(orderId: string): Promise<FormState> {
  const user = await requireClient();
  try {
    await cancelOwnOrder(orderId, user);
  } catch (err) {
    return ruleErrorState(err);
  }
  refresh();
  return { ok: true, message: "Order cancelled" };
}

type Learn = { itemId: string; alias: string }[];

/** Owner creates an order (typed in, or read from a WhatsApp message). */
export async function createOrderAction(
  input: unknown,
  options: { source: "owner" | "whatsapp"; learn?: Learn } = { source: "owner" },
): Promise<FormState> {
  const user = await requireManager();
  const parsed = orderInputSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: parsed.error.issues[0]?.message };
  let id: string;
  try {
    id = (await createOrder(parsed.data, user, options.source === "whatsapp" ? "whatsapp" : "owner", todayIso())).id;
    for (const { itemId, alias } of options.learn ?? []) await addItemAlias(itemId, alias);
  } catch (err) {
    return ruleErrorState(err);
  }
  redirect(`/admin/orders/${id}?created=1`);
}

export async function updateOrderAction(orderId: string, input: unknown): Promise<FormState> {
  const user = await requireManager();
  const parsed = orderInputSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: parsed.error.issues[0]?.message };
  try {
    await updateOrder(orderId, parsed.data, user, todayIso());
  } catch (err) {
    return ruleErrorState(err);
  }
  redirect(`/admin/orders/${orderId}?saved=1`);
}

export async function setOrderStatusAction(orderId: string, status: OrderStatus): Promise<FormState> {
  const user = await requireManager();
  if (!orderStatuses.includes(status)) return { message: "Unknown status" };
  try {
    await setOrderStatus(orderId, status, user);
  } catch (err) {
    return ruleErrorState(err);
  }
  refresh();
  return { ok: true };
}

export async function confirmAllNewAction(date: string): Promise<FormState> {
  const user = await requireManager();
  const count = await confirmAllNew(date, user);
  refresh();
  return { ok: true, message: `${count} order${count === 1 ? "" : "s"} confirmed` };
}

/** Tick marks on the daily order sheet. */
export async function setPackedAction(
  date: string,
  locationId: string,
  itemIds: string[] | "all",
  packed: boolean,
): Promise<FormState> {
  await requireManager();
  try {
    await setLinesPacked(date, locationId, itemIds, packed);
  } catch (err) {
    return ruleErrorState(err);
  }
  refresh();
  return { ok: true };
}

export async function markLocationPackedAction(date: string, locationId: string): Promise<FormState> {
  const user = await requireManager();
  const count = await markLocationPacked(date, locationId, user);
  refresh();
  return { ok: true, message: `${count} order${count === 1 ? "" : "s"} marked packed` };
}
