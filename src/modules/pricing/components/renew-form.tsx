"use client";

import { useActionState, useState } from "react";

import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { Field, Input, Toggle } from "@/components/ui/input";
import { addDays, type IsoDate } from "@/lib/dates";
import { formatDate, formatMoney } from "@/lib/format";
import { emptyFormState } from "@/lib/forms";

import { renewPriceListAction } from "../actions";
import { adjustRate, suggestPriceListName } from "../rules";
import type { PriceList } from "../schema";
import { ValidityFields } from "./validity-fields";

export function RenewForm({
  list,
  defaultFrom,
  defaultTo,
  sample,
}: {
  list: PriceList;
  defaultFrom: IsoDate;
  defaultTo: IsoDate | null;
  /** A few items to preview the % change on. */
  sample: { name: string; rate: number }[];
}) {
  const [state, action] = useActionState(renewPriceListAction.bind(null, list.id), emptyFormState);
  const [range, setRange] = useState<[IsoDate, IsoDate | null]>([defaultFrom, defaultTo]);
  const [percent, setPercent] = useState("0");
  const [round, setRound] = useState(true);
  const e = state.errors ?? {};
  const pct = Number(percent) || 0;
  const oldEndsEarly = !list.validTo || list.validTo >= range[0];

  return (
    <form action={action} className="max-w-2xl space-y-4">
      <Card>
        <CardHeader title="New dates" />
        <CardBody className="space-y-4">
          <ValidityFields
            defaultFrom={defaultFrom}
            defaultTo={defaultTo}
            errors={e}
            onChange={(from, to) => setRange([from, to])}
          />
          {oldEndsEarly && range[0] > list.validFrom ? (
            <p className="text-sm text-warning">
              &ldquo;{list.name}&rdquo; will now end on {formatDate(addDays(range[0], -1))}, the day before the new
              list starts.
            </p>
          ) : null}
          <Field label="Name" htmlFor="name" hint="Leave blank to name it by its months">
            <Input id="name" name="name" placeholder={suggestPriceListName(range[0], range[1])} />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Rates"
          description={`All ${list.entries.length} rates are copied. You can still change each one after.`}
        />
        <CardBody className="space-y-4">
          <Field
            label="Change all rates by (%)"
            htmlFor="adjustPercent"
            error={e.adjustPercent}
            hint="For example 5 for 5% more, or -3 for 3% less. 0 keeps the same rates."
          >
            <Input
              id="adjustPercent"
              name="adjustPercent"
              inputMode="decimal"
              value={percent}
              onChange={(ev) => setPercent(ev.target.value)}
              className="max-w-40"
            />
          </Field>
          <div onChange={(ev) => setRound((ev.target as HTMLInputElement).checked)}>
            <Toggle name="roundRates" label="Round to whole rupees" defaultChecked />
          </div>
          {pct !== 0 && sample.length ? (
            <ul className="divide-y divide-border rounded-lg border border-border text-sm">
              {sample.map((s) => (
                <li key={s.name} className="flex justify-between gap-3 px-3 py-2">
                  <span className="truncate">{s.name}</span>
                  <span className="tabular shrink-0 text-muted">
                    {formatMoney(s.rate)} →{" "}
                    <strong className="text-foreground">{formatMoney(adjustRate(s.rate, pct, round))}</strong>
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </CardBody>
      </Card>

      <FormMessage state={state} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton>Create new list</SubmitButton>
        <ButtonLink href={`/admin/price-lists/${list.id}`} variant="ghost">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
