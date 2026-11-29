"use client";

import { useState } from "react";

import { formatDateShort, formatMoney, formatMoneyShort } from "@/lib/format";

type Day = { date: string; total: number; invoices: number };
type Bar = Day & { label: string; title: string };

const monthFmt = new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" });

/** Long ranges become one bar per month so bars stay readable on a phone. */
function toBars(days: Day[]): Bar[] {
  if (days.length <= 45) {
    return days.map((d) => ({ ...d, label: formatDateShort(d.date), title: formatDateShort(d.date) }));
  }
  const months = new Map<string, Bar>();
  for (const d of days) {
    const key = d.date.slice(0, 7);
    const m = months.get(key) ?? {
      date: `${key}-01`,
      total: 0,
      invoices: 0,
      label: monthFmt.format(new Date(`${key}-01T00:00:00Z`)),
      title: monthFmt.format(new Date(`${key}-01T00:00:00Z`)),
    };
    m.total = Math.round((m.total + d.total) * 100) / 100;
    m.invoices += d.invoices;
    months.set(key, m);
  }
  return [...months.values()];
}

/**
 * One series (sales per day): thin brand-coloured bars, rounded tops on
 * the baseline, a tooltip on hover or focus. The tables below the chart
 * carry the same numbers for anyone who can't read the bars.
 */
export function SalesByDayChart({ days: input }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const days = toBars(input);
  const max = Math.max(...days.map((d) => d.total), 1);
  // Label only a few dates so they never collide.
  const every = Math.max(1, Math.ceil(days.length / 8));
  const shown = active !== null ? days[active] : null;

  return (
    <div>
      <div className="mb-2 h-10 text-sm" aria-live="polite">
        {shown ? (
          <>
            <div className="font-medium">{shown.title}</div>
            <div className="tabular text-muted">
              {formatMoney(shown.total)} · {shown.invoices} invoice{shown.invoices === 1 ? "" : "s"}
            </div>
          </>
        ) : (
          <div className="text-muted">Point at a bar to see its total.</div>
        )}
      </div>
      <div className="relative">
        {/* Recessive guide at the top value. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border" />
        <span className="tabular absolute -top-2.5 right-0 bg-surface pl-1 text-[11px] text-muted">{formatMoneyShort(max)}</span>
        <div className="flex h-44 items-end gap-[2px] border-b border-border pt-3" onMouseLeave={() => setActive(null)}>
          {days.map((d, i) => (
            <button
              key={d.date}
              type="button"
              aria-label={`${d.title}: ${formatMoney(d.total)}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="group flex h-full min-w-0 flex-1 items-end focus:outline-none"
            >
              <span
                className={`mx-auto block w-full max-w-10 rounded-t-[4px] transition-colors ${
                  d.total ? (active === i ? "bg-brand-strong" : "bg-brand group-focus-visible:bg-brand-strong") : ""
                }`}
                style={{ height: d.total ? `${Math.max(2, (d.total / max) * 100)}%` : 0 }}
              />
            </button>
          ))}
        </div>
        <div className="mt-1 flex gap-[2px] text-[11px] text-muted">
          {days.map((d, i) => (
            <span key={d.date} className="min-w-0 flex-1 overflow-visible text-center whitespace-nowrap">
              {i % every === 0 ? d.label : ""}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
