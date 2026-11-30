"use client";

import { AlertCircle, History, LoaderCircle, PackageSearch, Send } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/page";
import { SearchInput } from "@/components/ui/search-input";
import type { IsoDate } from "@/lib/dates";
import { formatMoney, formatQty } from "@/lib/format";
import type { FormState } from "@/lib/forms";
import { cn } from "@/lib/utils";
import type { ItemRow } from "@/modules/catalog/queries";
import type { Category } from "@/modules/catalog/schema";
import { pickPriceList, resolveRate } from "@/modules/pricing/rules";
import type { PriceList } from "@/modules/pricing/schema";

import { isValidQty } from "../rules";
import { DeliveryFields, type CustomerOption, type DeliveryValue } from "./delivery-fields";
import { QtyStepper } from "./qty-stepper";

export type OrderDraft = DeliveryValue & { notes: string; qty: Record<string, string> };

export type OpenOrderRef = { id: string; number: string; locationId: string; deliveryDate: IsoDate };

/**
 * Pick items and quantities for one delivery. Used by customers (portal)
 * and the owner (new and edit). Only the owner sees rates: they follow the
 * customer's price list for the chosen delivery date.
 */
export function OrderBuilder({
  mode,
  customers,
  items,
  categories,
  priceLists,
  initial,
  today,
  lastOrders = {},
  openOrders = [],
  editingId,
  action,
  submitLabel,
}: {
  mode: "client" | "owner";
  customers: CustomerOption[];
  items: ItemRow[];
  categories: Category[];
  priceLists: PriceList[];
  initial: OrderDraft;
  today: IsoDate;
  /** Lines of the latest order per location, for "Repeat last order". */
  lastOrders?: Record<string, { itemId: string; qty: number }[]>;
  /** Other open orders, to warn about a second order for the same day. */
  openOrders?: OpenOrderRef[];
  editingId?: string;
  action: (input: unknown) => Promise<FormState>;
  submitLabel: string;
}) {
  const [draft, setDraft] = useState(initial);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();
  const isClient = mode === "client";

  const list = pickPriceList(priceLists, draft.customerId, draft.deliveryDate);
  const rateOf = (item: ItemRow) => resolveRate(item, list).rate;

  const selected = items.filter((i) => Number(draft.qty[i.id]) > 0);
  const invalid = new Set(
    Object.entries(draft.qty)
      .filter(([id, v]) => {
        if (!v) return false;
        const item = items.find((i) => i.id === id);
        return !item || !isValidQty(Number(v), item.allowDecimal);
      })
      .map(([id]) => id),
  );
  const total = selected.reduce((sum, i) => sum + rateOf(i) * Number(draft.qty[i.id]), 0);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (category === "selected") return Number(draft.qty[i.id]) > 0;
      if (category !== "all" && i.categoryId !== category) return false;
      return !q || i.name.toLowerCase().includes(q) || i.aliases.some((a) => a.includes(q));
    });
  }, [items, query, category, draft.qty]);

  const last = lastOrders[draft.locationId];
  const sameDay = openOrders.find(
    (o) => o.id !== editingId && o.locationId === draft.locationId && o.deliveryDate === draft.deliveryDate,
  );

  function setQty(itemId: string, value: string) {
    setDraft((d) => ({ ...d, qty: { ...d.qty, [itemId]: value } }));
  }

  function repeatLast() {
    if (!last) return;
    const available = new Set(items.map((i) => i.id));
    setDraft((d) => ({
      ...d,
      qty: Object.fromEntries(last.filter((l) => available.has(l.itemId)).map((l) => [l.itemId, String(l.qty)])),
    }));
    setCategory("selected");
  }

  function submit() {
    if (invalid.size) {
      setState({ message: "Check the highlighted quantities. Items sold per piece need whole numbers." });
      return;
    }
    const payload = {
      customerId: draft.customerId,
      locationId: draft.locationId,
      deliveryDate: draft.deliveryDate,
      notes: draft.notes,
      lines: selected.map((i) => ({ itemId: i.id, qty: Number(draft.qty[i.id]) })),
    };
    startTransition(async () => setState((await action(payload)) ?? {}));
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardBody>
          <DeliveryFields
            customers={customers}
            value={draft}
            onChange={(v) => setDraft((d) => ({ ...d, ...v, qty: v.customerId !== d.customerId ? {} : d.qty }))}
            today={today}
            showCustomer={!isClient && !editingId}
            allowPast={!isClient}
            errors={state.errors}
          />
          {sameDay ? (
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>
                There is already an order for this location on this day ({sameDay.number}).{" "}
                <Link
                  href={isClient ? `/portal/orders/${sameDay.id}` : `/admin/orders/${sameDay.id}`}
                  className="font-medium underline"
                >
                  Open it
                </Link>{" "}
                to change it, or carry on to send a second order.
              </span>
            </p>
          ) : null}
        </CardBody>
      </Card>

      {draft.customerId ? (
        <Card>
          <CardHeader
            title="Items"
            description={isClient ? undefined : list ? `Rates from price list "${list.name}"` : "Standard rates"}
            action={
              last && selected.length === 0 ? (
                <Button type="button" variant="soft" size="sm" onClick={repeatLast}>
                  <History /> Repeat last order
                </Button>
              ) : null
            }
          />
          <CardBody className="pt-3">
            <SearchInput value={query} onValueChange={setQuery} placeholder="Search items" className="mb-3" />
            <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-5 sm:px-5">
              {[
                { id: "all", name: "All" },
                ...(selected.length ? [{ id: "selected", name: `Selected ${selected.length}` }] : []),
                ...categories,
              ].map((c) => (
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
              <EmptyState icon={PackageSearch} title="No items found" className="py-8" />
            ) : (
              <ul className="-mx-4 divide-y divide-border sm:-mx-5">
                {visible.map((item) => {
                  const qty = draft.qty[item.id] ?? "";
                  return (
                    <li key={item.id} className="flex items-center gap-3 px-4 py-2 sm:px-5">
                      <div className="min-w-0 flex-1">
                        <div className={cn("truncate", Number(qty) > 0 ? "font-semibold" : "font-medium")}>
                          {item.name}
                        </div>
                        <div className={cn("tabular text-xs text-muted", isClient && "sm:hidden")}>
                          {isClient ? (
                            item.unitSymbol
                          ) : (
                            <>
                              {formatMoney(rateOf(item))} / {item.unitSymbol}
                              {Number(qty) > 0 ? (
                                <span className="text-foreground"> · {formatMoney(rateOf(item) * Number(qty))}</span>
                              ) : null}
                            </>
                          )}
                        </div>
                      </div>
                      <span className="hidden w-10 text-right text-xs text-muted sm:block">{item.unitSymbol}</span>
                      <QtyStepper
                        label={item.name}
                        value={qty}
                        onChange={(v) => setQty(item.id, v)}
                        invalid={invalid.has(item.id)}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>
      ) : null}

      {draft.customerId ? (
        <Card>
          <CardHeader title="Note" description={isClient ? "Anything we should know? (optional)" : "Optional"} />
          <CardBody className="pt-3">
            <Textarea
              aria-label="Note"
              value={draft.notes}
              onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
              rows={2}
              placeholder={isClient ? "e.g. deliver before 7 am" : ""}
            />
          </CardBody>
        </Card>
      ) : null}

      {state.message && !state.ok ? <FormMessage state={state} /> : null}

      {/* Sticky summary and submit */}
      <div
        className={cn(
          "sticky z-10 bottom-[calc(4.5rem+env(safe-area-inset-bottom))]",
          isClient ? "md:bottom-4" : "lg:bottom-4",
        )}
      >
        <div className="flex items-center gap-3 rounded-xl border border-border bg-foreground px-4 py-3 text-background shadow-lg">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold">
              {selected.length} item{selected.length === 1 ? "" : "s"}
            </div>
            <div className="tabular truncate text-xs opacity-75">
              {selected.length
                ? `${isClient ? "" : `About ${formatMoney(total)} · `}${selected
                    .slice(0, 3)
                    .map((i) => `${i.name} ${formatQty(Number(draft.qty[i.id]))}`)
                    .join(", ")}${selected.length > 3 ? "…" : ""}`
                : "Add quantities to items above"}
            </div>
          </div>
          <Button type="button" onClick={submit} disabled={pending || selected.length === 0 || !draft.locationId}>
            {pending ? <LoaderCircle className="animate-spin" /> : <Send />} {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
