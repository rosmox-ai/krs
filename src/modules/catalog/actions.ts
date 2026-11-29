"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { requireManager } from "@/lib/auth/session";
import { fieldErrors, formValues, ruleErrorState, type FormState } from "@/lib/forms";

import { itemInputSchema, rateChangeSchema } from "./schema";
import { createItem, updateDefaultRates, updateItem } from "./service";

export async function saveItemAction(
  itemId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireManager();
  const parsed = itemInputSchema.safeParse(formValues(formData, ["active"]));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  try {
    if (itemId) await updateItem(itemId, parsed.data);
    else await createItem(parsed.data);
  } catch (err) {
    return ruleErrorState(err);
  }

  if (formData.get("next") === "another") {
    refresh();
    return { ok: true, message: `${parsed.data.name} added. Add the next one.` };
  }
  redirect("/admin/items");
}

export async function saveDefaultRatesAction(changes: unknown): Promise<FormState> {
  await requireManager();
  const parsed = rateChangeSchema.safeParse(changes);
  if (!parsed.success) return { message: "Some rates are not valid numbers" };
  await updateDefaultRates(parsed.data);
  refresh();
  return { ok: true, message: `${parsed.data.length} rate${parsed.data.length === 1 ? "" : "s"} saved` };
}
