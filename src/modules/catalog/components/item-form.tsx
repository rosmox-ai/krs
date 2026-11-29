"use client";

import { useActionState, useRef } from "react";

import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { Field, Input, Select, Toggle } from "@/components/ui/input";
import { emptyFormState } from "@/lib/forms";

import { saveItemAction } from "../actions";
import type { Category, Item, Unit } from "../schema";

export function ItemForm({
  item,
  categories,
  units,
}: {
  item?: Item;
  categories: Category[];
  units: Unit[];
}) {
  const [state, action] = useActionState(saveItemAction.bind(null, item?.id ?? null), emptyFormState);
  const formRef = useRef<HTMLFormElement>(null);
  const e = state.errors ?? {};
  // A fresh form after "Save and add another".
  const formKey = state.ok ? state.message : "form";

  return (
    <form ref={formRef} action={action} key={formKey} className="max-w-2xl space-y-4">
      <Card>
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Item name" htmlFor="name" error={e.name} className="sm:col-span-2">
            <Input id="name" name="name" defaultValue={item?.name} autoFocus={!item} required aria-invalid={!!e.name} />
          </Field>
          <Field label="Default rate (₹)" htmlFor="defaultRate" error={e.defaultRate} hint="Per unit, before any customer price list">
            <Input
              id="defaultRate"
              name="defaultRate"
              inputMode="decimal"
              defaultValue={item?.defaultRate}
              aria-invalid={!!e.defaultRate}
            />
          </Field>
          <Field label="Unit" htmlFor="unitId" error={e.unitId}>
            <Select id="unitId" name="unitId" defaultValue={item?.unitId ?? units[0]?.id}>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.symbol})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Category" htmlFor="categoryId" error={e.categoryId}>
            <Select id="categoryId" name="categoryId" defaultValue={item?.categoryId ?? categories[0]?.id}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Code" htmlFor="code" error={e.code} hint={item ? undefined : "Leave blank to use the next number"}>
            <Input id="code" name="code" defaultValue={item?.code} aria-invalid={!!e.code} />
          </Field>
          <Field
            label="Other names"
            htmlFor="aliases"
            className="sm:col-span-2"
            hint="Local names or spellings customers use, separated by commas. Used to read orders pasted from WhatsApp."
          >
            <Input id="aliases" name="aliases" defaultValue={item?.aliases?.join(", ")} placeholder="e.g. bhindi, okra" />
          </Field>
          <div className="sm:col-span-2">
            <Toggle
              name="active"
              label="Available"
              description="Hidden items can't be ordered, but old orders and invoices keep them."
              defaultChecked={item?.active ?? true}
            />
          </div>
        </CardBody>
      </Card>

      <FormMessage state={state} />

      <div className="flex flex-wrap gap-2">
        <SubmitButton name="next" value="list">{item ? "Save changes" : "Add item"}</SubmitButton>
        {!item ? (
          <SubmitButton name="next" value="another" variant="secondary">
            Add and add another
          </SubmitButton>
        ) : null}
        <ButtonLink href="/admin/items" variant="ghost">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
