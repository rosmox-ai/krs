"use server";

import { refresh } from "next/cache";

import { requireManager } from "@/lib/auth/session";
import { fieldErrors, formValues, ruleErrorState, type FormState } from "@/lib/forms";
import { formatMoney } from "@/lib/format";

import { paymentInputSchema } from "./schema";
import { deletePayment, recordPayment } from "./service";

export async function recordPaymentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireManager();
  const parsed = paymentInputSchema.safeParse(formValues(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  try {
    await recordPayment(parsed.data);
  } catch (err) {
    return ruleErrorState(err);
  }
  refresh();
  return { ok: true, message: `${formatMoney(parsed.data.amount)} recorded` };
}

export async function deletePaymentAction(paymentId: string): Promise<FormState> {
  await requireManager();
  try {
    await deletePayment(paymentId);
  } catch (err) {
    return ruleErrorState(err);
  }
  refresh();
  return { ok: true, message: "Payment removed" };
}
