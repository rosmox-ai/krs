"use client";

import { PackageSearch, Wand2, X } from "lucide-react";
import { useMemo, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/page";
import { RateInput } from "@/components/ui/rate-input";
import { SaveBar } from "@/components/ui/save-bar";
import { SearchInput } from "@/components/ui/search-input";
import { parseRate, useDraftValues } from "@/lib/hooks/use-draft-values";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ItemRow } from "@/modules/catalog/queries";
import type { Category } from "@/modules/catalog/schema";

import { savePriceListRatesAction } from "../actions";

type Show = "all" | "listed" | "missing";

/**
 * Spreadsheet-style rate editing for one price list. A blank rate means the
 * item is not in the list, so its default rate applies.
 */
export function RateGrid({
  priceListId,
  items,
  categories,
  savedRates,
}: {
  priceListId: string;
  items: ItemRow[];
  categories: Category[];
  savedRates: Record<string, string>;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [show, setShow] = useState<Show>("all");
  const [message, setMessage] = useState<string>();
  const [saving, startSaving] = useTransition();
  const rates = useDraftValues(savedRates);

  // Hidden items stay visible here only if they are already in the list.
  const rows = useMemo(() => items.filter((i) => i.active || savedRates[i.id]), [items, savedRates]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((i) => {
      const listed = (rates.values[i.id] ?? "").trim() !== "";
      return (
        (category === "all" || i.categoryId === category) &&
        (show === "all" || (show === "listed" ? listed : !listed)) &&
        (!q || i.name.toLowerCase().includes(q) || i.code.toLowerCase() === q)
      );
    });
  }, [rows, query, category, show, rates.values]);

  const invalid = new Set(rates.changedKeys.filter((k) => Number.isNaN(parseRate(rates.values[k] ?? ""))));
  const listedCount = rows.filter((i) => (rates.values[i.id] ?? "").trim() !== "").length;
  const missing = rows.filter((i) => (rates.values[i.id] ?? "").trim() === "");

  function fillMissing() {
    rates.setMany(Object.fromEntries(missing.map((i) => [i.id, String(i.defaultRate)])));
  }

  function save() {
    if (invalid.size) {
      setMessage("Fix the highlighted rates first");
      return;
    }
    const entries = rows.flatMap((i) => {
      const rate = parseRate(rates.values[i.id] ?? "");
      return rate === null || Number.isNaN(rate) ? [] : [{ itemId: i.id, rate }];
    });
    startSaving(async () => {
      const res = await savePriceListRatesAction(priceListId, entries);
      if (res.ok) rates.commit();
      setMessage(res.message);
      setTimeout(() => setMessage(undefined), 2500);
    });
  }

  return (
    <>
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput
          value={query}
          onValueChange={setQuery}
          placeholder="Search items"
          className="sm:max-w-xs sm:flex-1"
        />
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-sm">
            {(
              [
                ["all", `All ${rows.length}`],
                ["listed", `In list ${listedCount}`],
                ["missing", `Not set ${missing.length}`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setShow(id)}
                className={cn(
                  "h-8 rounded-md px-2.5 font-medium",
                  show === id ? "bg-brand-soft text-brand-strong" : "text-muted hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {missing.length > 0 ? (
            <Button type="button" variant="secondary" size="sm" onClick={fillMissing}>
              <Wand2 /> Fill blanks with default
            </Button>
          ) : null}
        </div>
      </div>

      <div className="-mx-4 mb-4 flex gap-2 no-scrollbar overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {[{ id: "all", name: "All" }, ...categories].map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={cn(
              "h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium",
              category === c.id
                ? "border-brand bg-brand text-brand-foreground"
                : "border-border bg-surface hover:bg-surface-muted",
            )}
          >
            {c.name}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={PackageSearch} title="No items here" description="Try another search or filter." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <div className="hidden grid-cols-[1fr_7rem_8rem_2.5rem] items-center gap-3 border-b border-border bg-surface-muted px-4 py-2 text-xs font-medium tracking-wide text-muted uppercase sm:grid">
            <span>Item</span>
            <span className="text-right">Default</span>
            <span className="text-right">Agreed rate</span>
            <span />
          </div>
          <ul className="divide-y divide-border">
            {visible.map((item) => {
              const value = rates.values[item.id] ?? "";
              const rate = parseRate(value);
              const diff = rate !== null && !Number.isNaN(rate) ? rate - item.defaultRate : null;
              return (
                <li
                  key={item.id}
                  className="flex items-center gap-3 px-4 py-2 sm:grid sm:grid-cols-[1fr_7rem_8rem_2.5rem]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{item.name}</div>
                    <div className="text-xs text-muted">
                      per {item.unitSymbol}
                      <span className="sm:hidden"> · default {formatMoney(item.defaultRate)}</span>
                      {diff ? (
                        <span className={cn("ml-1.5", diff < 0 ? "text-success" : "text-warning")}>
                          {diff < 0 ? "▼" : "▲"} {formatMoney(Math.abs(diff))}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <span className="tabular hidden text-right text-sm text-muted sm:block">
                    {formatMoney(item.defaultRate)}
                  </span>
                  <div className="flex justify-end">
                    <RateInput
                      aria-label={`Agreed rate for ${item.name}`}
                      value={value}
                      placeholder={String(item.defaultRate)}
                      onChange={(e) => rates.set(item.id, e.target.value)}
                      changed={rates.isChanged(item.id)}
                      invalid={invalid.has(item.id)}
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name} from this list`}
                    onClick={() => rates.set(item.id, "")}
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-danger",
                      !value && "invisible",
                    )}
                  >
                    <X className="size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <p className="mt-3 text-sm text-muted">
        Blank rates are not in this list: the item&apos;s default rate is used for them.
      </p>

      <SaveBar
        changes={rates.changedKeys.length}
        saving={saving}
        onSave={save}
        onReset={() => {
          rates.reset();
          setMessage(undefined);
        }}
        message={message}
      />
    </>
  );
}
