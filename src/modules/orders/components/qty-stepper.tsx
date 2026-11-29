"use client";

import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";

/** − [qty] + control. Empty means not ordered. */
export function QtyStepper({
  value,
  onChange,
  label,
  invalid,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  invalid?: boolean;
}) {
  const n = Number(value) || 0;
  const step = (delta: number) => {
    const next = Math.max(0, Math.round((n + delta) * 1000) / 1000);
    onChange(next ? String(next) : "");
  };
  const active = n > 0;

  return (
    <div
      className={cn(
        "flex h-10 shrink-0 items-center rounded-lg border",
        invalid ? "border-danger bg-danger-soft" : active ? "border-brand bg-brand-soft/60" : "border-border bg-surface",
      )}
    >
      <button
        type="button"
        aria-label={`Less ${label}`}
        onClick={() => step(-1)}
        disabled={!active}
        className="flex h-full w-9 items-center justify-center text-muted disabled:opacity-30"
      >
        <Minus className="size-4" />
      </button>
      <input
        inputMode="decimal"
        aria-label={`Quantity of ${label}`}
        value={value}
        placeholder="0"
        onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
        onFocus={(e) => e.target.select()}
        className="tabular h-full w-12 bg-transparent text-center text-base font-semibold placeholder:font-normal placeholder:text-muted/50 focus:outline-none sm:text-sm"
      />
      <button
        type="button"
        aria-label={`More ${label}`}
        onClick={() => step(1)}
        className="flex h-full w-9 items-center justify-center text-brand"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
