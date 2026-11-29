"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { requireManager } from "@/lib/auth/session";
import { fieldErrors, ruleErrorState, type FormState } from "@/lib/forms";

import { invoiceInputSchema } from "./schema";
import { cancelInvoice, createInvoice, updateInvoice } from "./service";

export async function createInvoiceAction(input: unknown): Promise<FormState> {
  await requireManager();
  const parsed = invoiceInputSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: parsed.error.issues[0]?.message };
  let id: string;
  try {
    id = (await createInvoice(parsed.data)).id;
  } catch (err) {
    return ruleErrorState(err);
  }
  redirect(`/admin/invoices/${id}?created=1`);
}

export async function updateInvoiceAction(invoiceId: string, input: unknown): Promise<FormState> {
  await requireManager();
  const parsed = invoiceInputSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: parsed.error.issues[0]?.message };
  try {
    await updateInvoice(invoiceId, parsed.data);
  } catch (err) {
    return ruleErrorState(err);
  }
  redirect(`/admin/invoices/${invoiceId}?saved=1`);
}

export async function cancelInvoiceAction(invoiceId: string): Promise<FormState> {
  await requireManager();
  try {
    await cancelInvoice(invoiceId);
  } catch (err) {
    return ruleErrorState(err);
  }
  refresh();
  return { ok: true, message: "Invoice cancelled" };
}
