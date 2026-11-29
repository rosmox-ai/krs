import Link from "next/link";

import { cn } from "@/lib/utils";

/** Link-based filter chips; the selected value lives in the URL. */
export function FilterTabs({
  options,
  value,
  hrefFor,
}: {
  options: { value: string; label: string; count?: number }[];
  value: string;
  hrefFor: (value: string) => string;
}) {
  return (
    <div className="-mx-4 mb-4 flex gap-2 no-scrollbar overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Link
            key={o.value}
            href={hrefFor(o.value)}
            scroll={false}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors",
              active
                ? "border-brand bg-brand text-brand-foreground"
                : "border-border bg-surface text-foreground hover:bg-surface-muted",
            )}
          >
            {o.label}
            {o.count !== undefined ? (
              <span className={cn("tabular text-xs", active ? "opacity-80" : "text-muted")}>
                {o.count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}
