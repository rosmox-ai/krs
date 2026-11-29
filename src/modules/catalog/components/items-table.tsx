"use client";

import { ChevronRight, Eye, EyeOff, PackageSearch } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/page";
import { RateInput } from "@/components/ui/rate-input";
import { SaveBar } from "@/components/ui/save-bar";
import { SearchInput } from "@/components/ui/search-input";
import { parseRate, useDraftValues } from "@/lib/hooks/use-draft-values";
import { cn } from "@/lib/utils";

import { saveDefaultRatesAction } from "../actions";
import type { ItemRow } from "../queries";
import type { Category } from "../schema";

export function ItemsTable({
  items,
  categories,
  savedRates,
}: {
  items: ItemRow[];
  categories: Category[];
  savedRates: Record<string, string>;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [showHidden, setShowHidden] = useState(false);
  const [message, setMessage] = useState<string>();
  const [saving, startSaving] = useTransition();
  const rates = useDraftValues(savedRates);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) =>
        (showHidden || i.active) &&
        (category === "all" || i.categoryId === category) &&
        (!q || i.name.toLowerCase().includes(q) || i.code.toLowerCase() === q),
    );
  }, [items, query, category, showHidden]);

  const invalid = rates.changedKeys.filter((k) => Number.isNaN(parseRate(rates.values[k])) || parseRate(rates.values[k]) === null);
  const hiddenCount = items.filter((i) => !i.active).length;

  function save() {
    if (invalid.length) {
      setMessage("Fix the highlighted rates first");
      return;
    }
    const changes = rates.changedKeys.map((id) => ({ id, rate: parseRate(rates.values[id]) as number }));
    startSaving(async () => {
      const res = await saveDefaultRatesAction(changes);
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
          placeholder="Search items or type a code"
          className="sm:max-w-xs sm:flex-1"
        />
        {hiddenCount > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowHidden((v) => !v)}
            className="self-start sm:self-auto"
          >
            {showHidden ? <EyeOff /> : <Eye />}
            {showHidden ? "Hide hidden items" : `Show hidden (${hiddenCount})`}
          </Button>
        ) : null}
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
        <EmptyState icon={PackageSearch} title="No items found" description="Try another name or category." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <div className="hidden grid-cols-[4rem_1fr_6rem_8rem_2rem] items-center gap-3 border-b border-border bg-surface-muted px-4 py-2 text-xs font-medium tracking-wide text-muted uppercase sm:grid">
            <span>Code</span>
            <span>Item</span>
            <span>Unit</span>
            <span className="text-right">Default rate</span>
            <span />
          </div>
          <ul className="divide-y divide-border">
            {visible.map((item) => (
              <li
                key={item.id}
                className={cn(
                  "flex items-center gap-3 px-4 py-2 sm:grid sm:grid-cols-[4rem_1fr_6rem_8rem_2rem]",
                  !item.active && "bg-surface-muted/60",
                )}
              >
                <span className="tabular hidden text-sm text-muted sm:block">{item.code}</span>
                <Link href={`/admin/items/${item.id}`} className="min-w-0 flex-1 py-1 hover:text-brand">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-medium">{item.name}</span>
                    {!item.active ? <Badge>Hidden</Badge> : null}
                  </span>
                  <span className="block text-xs text-muted sm:hidden">
                    #{item.code} · per {item.unitSymbol}
                  </span>
                </Link>
                <span className="hidden text-sm text-muted sm:block">{item.unitSymbol}</span>
                <div className="flex justify-end">
                  <RateInput
                    aria-label={`Default rate for ${item.name}`}
                    value={rates.values[item.id] ?? ""}
                    onChange={(e) => rates.set(item.id, e.target.value)}
                    changed={rates.isChanged(item.id)}
                    invalid={invalid.includes(item.id)}
                  />
                </div>
                <Link
                  href={`/admin/items/${item.id}`}
                  aria-label={`Edit ${item.name}`}
                  className="hidden size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-muted sm:flex"
                >
                  <ChevronRight className="size-4" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-3 text-sm text-muted">
        Default rates apply when a customer has no price list, or the list doesn&apos;t include the item.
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
