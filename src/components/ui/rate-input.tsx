"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Compact ₹ input for rate grids. Highlights when changed or invalid. */
export function RateInput({
  changed,
  invalid,
  className,
  ...props
}: ComponentProps<"input"> & { changed?: boolean; invalid?: boolean }) {
  return (
    <div className="relative w-28 shrink-0">
      <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted">
        ₹
      </span>
      <input
        inputMode="decimal"
        autoComplete="off"
        aria-invalid={invalid || undefined}
        className={cn(
          "tabular h-10 w-full rounded-lg border border-border bg-surface pr-2.5 pl-6 text-right text-base placeholder:text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none sm:text-sm",
          changed && "border-accent bg-accent-soft/60",
          invalid && "border-danger bg-danger-soft",
          className,
        )}
        {...props}
      />
    </div>
  );
}
