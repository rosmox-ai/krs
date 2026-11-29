"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { requireManager } from "@/lib/auth/session";
import { fieldErrors, formValues, ruleErrorState, type FormState } from "@/lib/forms";
import { customerLoginInputSchema, pinField } from "@/modules/users/schema";
import { addCustomerLogin, resetCustomerPin, setCustomerLoginActive } from "@/modules/users/service";

import { customerInputSchema, locationInputSchema } from "./schema";
import { createCustomer, saveLocation, updateCustomer } from "./service";

export async function saveCustomerAction(
  customerId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireManager();
  const parsed = customerInputSchema.safeParse(
    formValues(formData, ["active"]),
  );
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  let id = customerId;
  try {
    if (customerId) {
      await updateCustomer(customerId, parsed.data);
    } else {
      const locationName = String(formData.get("locationName") ?? "").trim();
      const customer = await createCustomer(
        parsed.data,
        locationName
          ? {
              name: locationName,
              address: parsed.data.address,
              contactName: "",
              phone: parsed.data.phone,
              route: "",
              active: true,
            }
          : undefined,
      );
      id = customer.id;
    }
  } catch (err) {
    return ruleErrorState(err);
  }
  redirect(`/admin/customers/${id}`);
}

export async function saveLocationAction(
  customerId: string,
  locationId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireManager();
  const values = formValues(formData, ["active"]);
  if (!locationId) values.active = true;
  const parsed = locationInputSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  try {
    await saveLocation(customerId, locationId, parsed.data);
  } catch (err) {
    return ruleErrorState(err);
  }
  refresh();
  return { ok: true, message: locationId ? "Location saved" : `${parsed.data.name} added` };
}

export async function addLoginAction(
  customerId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireManager();
  const parsed = customerLoginInputSchema.safeParse(formValues(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  try {
    await addCustomerLogin(customerId, parsed.data);
  } catch (err) {
    return ruleErrorState(err);
  }
  refresh();
  return {
    ok: true,
    message: `Login added. Share the phone number and PIN with ${parsed.data.name}.`,
  };
}

export async function resetPinAction(
  customerId: string,
  userId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireManager();
  const parsed = pinField.safeParse(formData.get("pin"));
  if (!parsed.success) return { errors: { pin: parsed.error.issues[0].message } };
  try {
    await resetCustomerPin(customerId, userId, parsed.data);
  } catch (err) {
    return ruleErrorState(err);
  }
  return { ok: true, message: "PIN changed" };
}

export async function setLoginActiveAction(customerId: string, userId: string, active: boolean) {
  await requireManager();
  await setCustomerLoginActive(customerId, userId, active);
  refresh();
}
