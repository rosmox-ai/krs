"use client";

import { Search, X } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function SearchInput({
  value,
  onValueChange,
  className,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange"> & {
  value: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className="h-11 w-full rounded-lg border border-border bg-surface pr-9 pl-9 text-base placeholder:text-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        {...props}
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onValueChange("")}
          className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-muted"
        >
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  );
}
