"use client";

import { CalendarDays, MapPin } from "lucide-react";

import { Field, Select } from "@/components/ui/input";
import { addDays, type IsoDate } from "@/lib/dates";
import { formatDay } from "@/lib/format";
import { cn } from "@/lib/utils";

export type CustomerOption = {
  id: string;
  name: string;
  locations: { id: string; name: string }[];
};

export type DeliveryValue = { customerId: string; locationId: string; deliveryDate: IsoDate };

const chip =
  "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors";
const chipOn = "border-brand bg-brand text-brand-foreground";
const chipOff = "border-border bg-surface hover:bg-surface-muted";

/** Who (owner only), where and when an order is delivered. */
export function DeliveryFields({
  customers,
  value,
  onChange,
  today,
  showCustomer,
  allowPast,
  errors = {},
}: {
  customers: CustomerOption[];
  value: DeliveryValue;
  onChange: (value: DeliveryValue) => void;
  today: IsoDate;
  showCustomer: boolean;
  allowPast?: boolean;
  errors?: Record<string, string>;
}) {
  const customer = customers.find((c) => c.id === value.customerId);
  const quickDates = [
    { date: today, label: "Today" },
    { date: addDays(today, 1), label: "Tomorrow" },
    { date: addDays(today, 2), label: formatDay(addDays(today, 2)) },
  ];
  const custom = !quickDates.some((d) => d.date === value.deliveryDate);

  return (
    <div className="space-y-4">
      {showCustomer ? (
        <Field label="Customer" htmlFor="customerId" error={errors.customerId}>
          <Select
            id="customerId"
            value={value.customerId}
            onChange={(e) => {
              const next = customers.find((c) => c.id === e.target.value);
              onChange({ ...value, customerId: e.target.value, locationId: next?.locations[0]?.id ?? "" });
            }}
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
      ) : null}

      {customer ? (
        <div>
          <div className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
            <MapPin className="size-4 text-muted" /> Deliver to
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {customer.locations.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={value.locationId === l.id}
                onClick={() => onChange({ ...value, locationId: l.id })}
                className={cn(chip, value.locationId === l.id ? chipOn : chipOff)}
              >
                {l.name}
              </button>
            ))}
          </div>
          {errors.locationId ? <p className="mt-1 text-sm text-danger">{errors.locationId}</p> : null}
        </div>
      ) : null}

      <div>
        <div className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
          <CalendarDays className="size-4 text-muted" /> Delivery date
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {quickDates.map((d) => (
            <button
              key={d.date}
              type="button"
              aria-pressed={value.deliveryDate === d.date}
              onClick={() => onChange({ ...value, deliveryDate: d.date })}
              className={cn(chip, value.deliveryDate === d.date ? chipOn : chipOff)}
            >
              {d.label}
            </button>
          ))}
          <label className={cn(chip, "relative cursor-pointer", custom ? chipOn : chipOff)}>
            {custom ? formatDay(value.deliveryDate) : "Other date"}
            <input
              type="date"
              aria-label="Pick a delivery date"
              min={allowPast ? undefined : today}
              value={value.deliveryDate}
              onChange={(e) => e.target.value && onChange({ ...value, deliveryDate: e.target.value })}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        </div>
        {errors.deliveryDate ? <p className="mt-1 text-sm text-danger">{errors.deliveryDate}</p> : null}
      </div>
    </div>
  );
}
