"use client";

import { useState } from "react";

import { Field, Input } from "@/components/ui/input";
import { addDays, addMonths, daysBetween, type IsoDate } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const presets = [
  { id: "1m", label: "1 month", months: 1 },
  { id: "3m", label: "3 months", months: 3 },
  { id: "6m", label: "6 months", months: 6 },
  { id: "12m", label: "1 year", months: 12 },
  { id: "none", label: "No end date", months: null },
  { id: "custom", label: "Pick end date", months: undefined },
] as const;
type PresetId = (typeof presets)[number]["id"];

function endFor(start: IsoDate, months: number) {
  return addDays(addMonths(start, months), -1);
}

function presetFor(start: IsoDate, end: IsoDate | null): PresetId {
  if (!end) return "none";
  const match = presets.find((p) => typeof p.months === "number" && endFor(start, p.months) === end);
  return match?.id ?? "custom";
}

/**
 * Start date plus an end chosen by duration ("3 months") or picked
 * directly. Submits `validFrom` and `validTo` ("" for no end).
 */
export function ValidityFields({
  defaultFrom,
  defaultTo,
  errors = {},
  onChange,
}: {
  defaultFrom: IsoDate;
  defaultTo: IsoDate | null;
  errors?: Record<string, string>;
  onChange?: (from: IsoDate, to: IsoDate | null) => void;
}) {
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState<IsoDate | null>(defaultTo);
  const [preset, setPreset] = useState<PresetId>(presetFor(defaultFrom, defaultTo));

  function update(nextFrom: IsoDate, nextTo: IsoDate | null) {
    setFrom(nextFrom);
    setTo(nextTo);
    onChange?.(nextFrom, nextTo);
  }

  function choose(id: PresetId) {
    setPreset(id);
    const p = presets.find((x) => x.id === id)!;
    if (p.months === null) update(from, null);
    else if (typeof p.months === "number") update(from, endFor(from, p.months));
    else update(from, to ?? endFor(from, 3));
  }

  function changeFrom(value: IsoDate) {
    if (!value) return;
    const p = presets.find((x) => x.id === preset)!;
    update(value, typeof p.months === "number" ? endFor(value, p.months) : to);
  }

  const days = to && to >= from ? daysBetween(from, to) + 1 : null;

  return (
    <div className="space-y-4">
      <input type="hidden" name="validTo" value={to ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Starts on" htmlFor="validFrom" error={errors.validFrom}>
          <Input
            id="validFrom"
            name="validFrom"
            type="date"
            value={from}
            onChange={(e) => changeFrom(e.target.value)}
            required
            aria-invalid={!!errors.validFrom}
          />
        </Field>
        {preset === "custom" ? (
          <Field label="Ends on" htmlFor="validToPicker" error={errors.validTo}>
            <Input
              id="validToPicker"
              type="date"
              value={to ?? ""}
              min={from}
              onChange={(e) => update(from, e.target.value || null)}
              aria-invalid={!!errors.validTo}
            />
          </Field>
        ) : null}
      </div>

      <div>
        <div className="mb-1.5 text-sm font-medium">How long are these rates valid?</div>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => choose(p.id)}
              aria-pressed={preset === p.id}
              className={cn(
                "h-9 rounded-full border px-3.5 text-sm font-medium",
                preset === p.id
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-border bg-surface hover:bg-surface-muted",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
        {errors.validTo && preset !== "custom" ? <p className="mt-1.5 text-sm text-danger">{errors.validTo}</p> : null}
      </div>

      <p className="rounded-lg bg-surface-muted px-3 py-2 text-sm">
        {to ? (
          <>
            Valid <strong>{formatDate(from)}</strong> to <strong>{formatDate(to)}</strong>
            {days ? ` · ${days} days` : ""}. After that, default rates apply until you renew.
          </>
        ) : (
          <>
            Valid from <strong>{formatDate(from)}</strong> with no end date.
          </>
        )}
      </p>
    </div>
  );
}
