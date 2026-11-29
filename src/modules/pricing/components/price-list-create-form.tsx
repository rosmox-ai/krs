"use client";

import { useActionState, useState } from "react";

import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { Field, Input, SegmentedField, Select } from "@/components/ui/input";
import { addDays, addMonths, type IsoDate } from "@/lib/dates";
import { emptyFormState } from "@/lib/forms";

import { createPriceListAction } from "../actions";
import { suggestPriceListName } from "../rules";
import { ValidityFields } from "./validity-fields";

export function PriceListCreateForm({
  customers,
  defaultCustomerId,
  today,
}: {
  customers: { id: string; name: string; hasList: boolean }[];
  defaultCustomerId?: string;
  today: IsoDate;
}) {
  const [state, action] = useActionState(createPriceListAction, emptyFormState);
  const [customerId, setCustomerId] = useState(defaultCustomerId ?? "");
  const defaultTo = addDays(addMonths(today, 3), -1);
  const [range, setRange] = useState<[IsoDate, IsoDate | null]>([today, defaultTo]);
  const e = state.errors ?? {};
  const hasList = customers.find((c) => c.id === customerId)?.hasList ?? false;

  return (
    <form action={action} className="max-w-2xl space-y-4">
      <Card>
        <CardHeader title="Who and when" />
        <CardBody className="space-y-4">
          <Field label="Customer" htmlFor="customerId" error={e.customerId}>
            <Select
              id="customerId"
              name="customerId"
              value={customerId}
              onChange={(ev) => setCustomerId(ev.target.value)}
              required
            >
              <option value="" disabled>
                Choose a customer
              </option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <ValidityFields
            defaultFrom={today}
            defaultTo={defaultTo}
            errors={e}
            onChange={(from, to) => setRange([from, to])}
          />
          <Field label="Name" htmlFor="name" hint="Leave blank to name it by its months">
            <Input id="name" name="name" placeholder={suggestPriceListName(range[0], range[1])} />
          </Field>
          <input type="hidden" name="notes" value="" />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Starting rates" description="You can change every rate on the next screen." />
        <CardBody>
          <SegmentedField
            key={String(hasList)}
            name="startFrom"
            defaultValue={hasList ? "current" : "default"}
            options={[
              ...(hasList
                ? [{ value: "current", label: "Copy current rates", description: "From this customer's latest list" }]
                : []),
              { value: "default", label: "Item default rates", description: "Every item at its default rate" },
              { value: "empty", label: "Start empty", description: "Add only the items you agree on" },
            ]}
          />
        </CardBody>
      </Card>

      <FormMessage state={state} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton>Create and set rates</SubmitButton>
        <ButtonLink href="/admin/price-lists" variant="ghost">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
