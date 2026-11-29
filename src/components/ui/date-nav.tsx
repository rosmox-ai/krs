import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { addDays, type IsoDate } from "@/lib/dates";
import { formatDay } from "@/lib/format";

import { ButtonLink } from "./button";

/** ‹ Today › day switcher. `hrefFor` builds the link for a date. */
export function DateNav({
  date,
  today,
  hrefFor,
}: {
  date: IsoDate;
  today: IsoDate;
  hrefFor: (date: IsoDate) => string;
}) {
  const label = date === today ? "Today" : date === addDays(today, 1) ? "Tomorrow" : date === addDays(today, -1) ? "Yesterday" : formatDay(date);
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center rounded-lg border border-border bg-surface">
        <Link
          href={hrefFor(addDays(date, -1))}
          aria-label="Previous day"
          className="flex size-10 items-center justify-center text-muted hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
        </Link>
        <span className="min-w-32 text-center text-sm font-semibold">
          {label}
          <span className="block text-xs font-normal text-muted">{formatDay(date)}</span>
        </span>
        <Link
          href={hrefFor(addDays(date, 1))}
          aria-label="Next day"
          className="flex size-10 items-center justify-center text-muted hover:text-foreground"
        >
          <ChevronRight className="size-4" />
        </Link>
      </div>
      {date !== today ? (
        <ButtonLink href={hrefFor(today)} variant="ghost" size="sm">
          Today
        </ButtonLink>
      ) : (
        <ButtonLink href={hrefFor(addDays(today, 1))} variant="ghost" size="sm">
          Tomorrow
        </ButtonLink>
      )}
    </div>
  );
}
