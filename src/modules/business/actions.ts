"use server";

import { refresh, updateTag } from "next/cache";

import { requireRole } from "@/lib/auth/session";
import { store } from "@/lib/db/json-store";
import { fieldErrors, formValues, ruleErrorState, type FormState } from "@/lib/forms";

import { BUSINESS_CACHE_TAG } from "./queries";
import { businessInputSchema } from "./schema";
import { updateBusiness } from "./service";

/** Only the owner changes business settings. */
export async function saveBusinessAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("owner");
  const parsed = businessInputSchema.safeParse(formValues(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Check the highlighted fields" };
  try {
    await updateBusiness(parsed.data);
  } catch (err) {
    return ruleErrorState(err);
  }
  updateTag(BUSINESS_CACHE_TAG);
  return { ok: true, message: "Settings saved" };
}

/** Put the demo back to its starting data. Only while DEMO_MODE is on. */
export async function resetDemoDataAction(): Promise<FormState> {
  await requireRole("owner");
  if (process.env.DEMO_MODE === "false") return { message: "Demo reset is turned off" };
  store.reset();
  updateTag(BUSINESS_CACHE_TAG);
  refresh();
  return { ok: true, message: "Demo data reset" };
}
