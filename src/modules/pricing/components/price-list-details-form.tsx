"use client";

import { CalendarRange, Trash2 } from "lucide-react";
import { useActionState, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { Field, Input } from "@/components/ui/input";
import { emptyFormState } from "@/lib/forms";

import { deletePriceListAction, updatePriceListDetailsAction } from "../actions";
import { suggestPriceListName } from "../rules";
import type { PriceList } from "../schema";
import { ValidityFields } from "./validity-fields";

/** Change name and dates of a list (collapsed behind a button). */
export function PriceListDetailsForm({ list }: { list: PriceList }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(
    async (prev: typeof emptyFormState, formData: FormData) => {
      const res = await updatePriceListDetailsAction(list.id, prev, formData);
      if (res.ok) setOpen(false);
      return res;
    },
    emptyFormState,
  );
  const [range, setRange] = useState<[string, string | null]>([list.validFrom, list.validTo]);

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
          <CalendarRange /> Change dates or name
        </Button>
        {state.ok ? <span className="text-sm text-success">{state.message}</span> : null}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4 rounded-lg border border-brand/30 bg-brand-soft/30 p-4">
      <input type="hidden" name="customerId" value={list.customerId ?? ""} />
      <input type="hidden" name="notes" value={list.notes} />
      <ValidityFields
        defaultFrom={list.validFrom}
        defaultTo={list.validTo}
        errors={state.errors}
        onChange={(from, to) => setRange([from, to])}
      />
      <Field label="Name" htmlFor="name">
        <Input id="name" name="name" defaultValue={list.name} placeholder={suggestPriceListName(range[0], range[1])} />
      </Field>
      {state.message && !state.ok ? <FormMessage state={state} /> : null}
      <div className="flex gap-2">
        <SubmitButton>Save</SubmitButton>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function DeletePriceListButton({ list }: { list: PriceList }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="ghost"
      disabled={pending}
      className="text-danger hover:bg-danger-soft"
      onClick={() => {
        if (!confirm(`Delete "${list.name}"? Its rates will be gone. Past invoices are not changed.`)) return;
        startTransition(() => deletePriceListAction(list.id, list.customerId));
      }}
    >
      <Trash2 /> Delete
    </Button>
  );
}
