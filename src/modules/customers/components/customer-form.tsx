"use client";

import { useActionState } from "react";

import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { Field, Input, SegmentedField, Textarea, Toggle } from "@/components/ui/input";
import { emptyFormState } from "@/lib/forms";

import { saveCustomerAction } from "../actions";
import type { Customer } from "../schema";

export function CustomerForm({ customer }: { customer?: Customer }) {
  const [state, action] = useActionState(
    saveCustomerAction.bind(null, customer?.id ?? null),
    emptyFormState,
  );
  const e = state.errors ?? {};
  const cancelHref = customer ? `/admin/customers/${customer.id}` : "/admin/customers";

  return (
    <form action={action} className="max-w-2xl space-y-4">
      <Card>
        <CardHeader title="Details" />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer name" htmlFor="name" error={e.name} className="sm:col-span-2" hint="The name on invoices, e.g. the company or school">
            <Input id="name" name="name" defaultValue={customer?.name} autoFocus={!customer} required aria-invalid={!!e.name} />
          </Field>
          <Field label="Phone" htmlFor="phone" error={e.phone}>
            <Input id="phone" name="phone" type="tel" inputMode="numeric" defaultValue={customer?.phone} aria-invalid={!!e.phone} />
          </Field>
          <Field label="Email" htmlFor="email" error={e.email}>
            <Input id="email" name="email" type="email" defaultValue={customer?.email} aria-invalid={!!e.email} />
          </Field>
          <Field label="Billing address" htmlFor="address" error={e.address} className="sm:col-span-2">
            <Textarea id="address" name="address" defaultValue={customer?.address} rows={2} />
          </Field>
          {!customer ? (
            <Field
              label="First delivery location"
              htmlFor="locationName"
              hint="For example the branch or area. You can add more locations after saving."
              className="sm:col-span-2"
            >
              <Input id="locationName" name="locationName" placeholder="Main" />
            </Field>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Billing" />
        <CardBody className="space-y-4">
          <SegmentedField
            name="billingType"
            defaultValue={customer?.billingType ?? "credit"}
            options={[
              { value: "credit", label: "Credit", description: "Pays later. Invoices add to the amount owed." },
              { value: "cash", label: "Cash", description: "Pays on delivery." },
            ]}
          />
          {e.billingType ? <p className="text-sm text-danger">{e.billingType}</p> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Opening balance (₹)"
              htmlFor="openingBalance"
              error={e.openingBalance}
              hint="Amount already owed before using this app"
            >
              <Input
                id="openingBalance"
                name="openingBalance"
                inputMode="decimal"
                defaultValue={customer?.openingBalance || ""}
                placeholder="0"
                aria-invalid={!!e.openingBalance}
              />
            </Field>
          </div>
          <Field label="Notes" htmlFor="notes" error={e.notes}>
            <Textarea id="notes" name="notes" defaultValue={customer?.notes} rows={2} placeholder="Only you can see this" />
          </Field>
          {customer ? (
            <Toggle
              name="active"
              label="Active customer"
              description="Hidden customers can't sign in or order. Their history stays."
              defaultChecked={customer.active}
            />
          ) : (
            <input type="hidden" name="active" value="on" />
          )}
        </CardBody>
      </Card>

      <FormMessage state={state} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton>{customer ? "Save changes" : "Add customer"}</SubmitButton>
        <ButtonLink href={cancelHref} variant="ghost">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
