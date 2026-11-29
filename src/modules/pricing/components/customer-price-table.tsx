"use client";

import { useMemo, useState } from "react";

import { SearchInput } from "@/components/ui/search-input";
import { formatMoney } from "@/lib/format";

export type CustomerPriceRow = { id: string; name: string; unit: string; rate: number; nextRate: number | null };

/** Read-only rate list for customers, with search. */
export function CustomerPriceTable({ rows, showNext }: { rows: CustomerPriceRow[]; showNext: boolean }) {
  const [query, setQuery] = useState("");
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows;
  }, [rows, query]);

  return (
    <>
      <SearchInput value={query} onValueChange={setQuery} placeholder="Search items" className="mb-3 sm:max-w-xs" />
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="flex items-center gap-3 border-b border-border bg-surface-muted px-4 py-2 text-xs font-medium tracking-wide text-muted uppercase">
          <span className="flex-1">Item</span>
          <span className="w-24 text-right">Rate</span>
          {showNext ? <span className="w-24 text-right">New rate</span> : null}
        </div>
        <ul className="divide-y divide-border">
          {visible.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-4 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{r.name}</span>
                <span className="text-xs text-muted">per {r.unit}</span>
              </span>
              <span className="tabular w-24 text-right font-medium">{formatMoney(r.rate)}</span>
              {showNext ? (
                <span className="tabular w-24 text-right text-muted">
                  {r.nextRate === null ? "–" : formatMoney(r.nextRate)}
                </span>
              ) : null}
            </li>
          ))}
          {visible.length === 0 ? <li className="px-4 py-6 text-center text-sm text-muted">No items found</li> : null}
        </ul>
      </div>
    </>
  );
}
