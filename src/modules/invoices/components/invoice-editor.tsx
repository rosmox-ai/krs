"use client";

import { LoaderCircle, Plus, ReceiptText, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FormMessage } from "@/components/ui/form";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { RateInput } from "@/components/ui/rate-input";
import type { IsoDate } from "@/lib/dates";
import { formatDay, formatMoney, formatQty } from "@/lib/format";
import type { FormState } from "@/lib/forms";
import { cn } from "@/lib/utils";
import type { ItemRow } from "@/modules/catalog/queries";
import { pickPriceList, resolveRate } from "@/modules/pricing/rules";
import type { PriceList } from "@/modules/pricing/schema";

import { invoiceTotals, lineAmount } from "../rules";

export type EditorLine = { itemId: string; qty: string; rate: string; ordered: number | null };

export type InvoiceDraft = {
  customerId: string;
  locationId: string;
  date: IsoDate;
  deliveryDate: IsoDate;
  orderIds: string[];
  paymentType: "cash" | "credit";
  paidNow: boolean;
  paymentMode: "cash" | "upi" | "bank" | "cheque";
  discount: string;
  notes: string;
  lines: EditorLine[];
};

const num = (t: string) => {
  const n = Number(t.replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
};

/**
 * Build or change an invoice: delivered quantities (pre-filled from the
 * orders), rates (from the price list for the delivery day), discount and
 * how it is paid.
 */
export function InvoiceEditor({
  customerName,
  locations,
  items,
  priceLists,
  initial,
  orderNumbers,
  action,
  submitLabel,
}: {
  customerName: string;
  locations: { id: string; name: string }[];
  items: ItemRow[];
  priceLists: PriceList[];
  initial: InvoiceDraft;
  orderNumbers: string[];
  action: (input: unknown) => Promise<FormState>;
  submitLabel: string;
}) {
  const [draft, setDraft] = useState(initial);
  const [adding, setAdding] = useState("");
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();
  const itemById = new Map(items.map((i) => [i.id, i]));
  const list = pickPriceList(priceLists, draft.customerId, draft.deliveryDate);

  const parsed = draft.lines.map((l) => ({ ...l, q: num(l.qty || "0"), r: num(l.rate || "0") }));
  const bad = new Set(
    parsed
      .filter((l) => {
        const item = itemById.get(l.itemId);
        return Number.isNaN(l.q) || l.q < 0 || Number.isNaN(l.r) || l.r < 0 || (item && !item.allowDecimal && !Number.isInteger(l.q));
      })
      .map((l) => l.itemId),
  );
  const discount = num(draft.discount || "0");
  const totals = invoiceTotals(
    parsed.filter((l) => !bad.has(l.itemId) && l.q > 0).map((l) => ({ qty: l.q, rate: l.r })),
    Number.isNaN(discount) ? 0 : discount,
  );

  const set = (patch: Partial<InvoiceDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const setLine = (itemId: string, patch: Partial<EditorLine>) =>
    setDraft((d) => ({ ...d, lines: d.lines.map((l) => (l.itemId === itemId ? { ...l, ...patch } : l)) }));

  function addItem(itemId: string) {
    const item = itemById.get(itemId);
    if (!item || draft.lines.some((l) => l.itemId === itemId)) return;
    set({ lines: [...draft.lines, { itemId, qty: "", rate: String(resolveRate(item, list).rate), ordered: null }] });
    setAdding("");
  }

  function submit() {
    if (bad.size || Number.isNaN(discount)) {
      setState({ message: "Fix the highlighted numbers first." });
      return;
    }
    const payload = {
      customerId: draft.customerId,
      locationId: draft.locationId,
      date: draft.date,
      deliveryDate: draft.deliveryDate,
      orderIds: draft.orderIds,
      paymentType: draft.paymentType,
      paidNow: draft.paidNow,
      paymentMode: draft.paymentMode,
      discount: discount || 0,
      notes: draft.notes,
      lines: parsed.map((l) => ({ itemId: l.itemId, qty: l.q || 0, rate: l.r || 0 })),
    };
    startTransition(async () => setState((await action(payload)) ?? {}));
  }

  const notInvoiced = items.filter((i) => i.active && !draft.lines.some((l) => l.itemId === i.id));

  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <div className="font-semibold">{customerName}</div>
            <div className="text-sm text-muted">
              Delivery {formatDay(draft.deliveryDate)}
              {orderNumbers.length ? ` · from ${orderNumbers.join(", ")}` : ""}
            </div>
          </div>
          <Field label="Location" htmlFor="inv-location">
            <Select id="inv-location" value={draft.locationId} onChange={(e) => set({ locationId: e.target.value })} disabled={draft.orderIds.length > 0}>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Invoice date" htmlFor="inv-date" error={state.errors?.date}>
            <Input id="inv-date" type="date" value={draft.date} onChange={(e) => e.target.value && set({ date: e.target.value })} />
          </Field>
          <Field label="Payment" htmlFor="inv-type">
            <Select id="inv-type" value={draft.paymentType} onChange={(e) => set({ paymentType: e.target.value as "cash" | "credit", paidNow: e.target.value === "cash" ? draft.paidNow : false })}>
              <option value="credit">Credit (pay later)</option>
              <option value="cash">Cash</option>
            </Select>
          </Field>
          {draft.paymentType === "cash" ? (
            <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={draft.paidNow} onChange={(e) => set({ paidNow: e.target.checked })} className="size-4 accent-[var(--brand)]" />
                Paid on delivery
              </label>
              {draft.paidNow ? (
                <div className="w-40">
                  <Select aria-label="Paid by" value={draft.paymentMode} onChange={(e) => set({ paymentMode: e.target.value as InvoiceDraft["paymentMode"] })}>
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="bank">Bank transfer</option>
                    <option value="cheque">Cheque</option>
                  </Select>
                </div>
              ) : null}
            </div>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Items delivered"
          description="Change a quantity if a different amount was delivered. Set 0 if an item was not sent."
        />
        <CardBody className="pt-3">
          <div className="-mx-4 hidden grid-cols-[1fr_6rem_7rem_7rem_2.5rem] gap-3 border-b border-border px-4 pb-2 text-xs font-medium tracking-wide text-muted uppercase sm:-mx-5 sm:grid sm:px-5">
            <span>Item</span>
            <span className="text-right">Qty</span>
            <span className="text-right">Rate</span>
            <span className="text-right">Amount</span>
            <span />
          </div>
          <ul className="-mx-4 divide-y divide-border sm:-mx-5">
            {parsed.map((l) => {
              const item = itemById.get(l.itemId);
              const changed = l.ordered !== null && !Number.isNaN(l.q) && l.q !== l.ordered;
              return (
                <li key={l.itemId} className={cn("grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:grid-cols-[1fr_6rem_7rem_7rem_2.5rem] sm:px-5", l.q === 0 && "bg-surface-muted/60")}>
                  <div className="min-w-0">
                    <div className={cn("truncate font-medium", l.q === 0 && "text-muted line-through")}>{item?.name ?? "Removed item"}</div>
                    <div className="text-xs text-muted">
                      per {item?.unitSymbol}
                      {l.ordered !== null ? ` · ordered ${formatQty(l.ordered)}` : " · added"}
                      {changed ? <span className="text-accent"> · changed</span> : null}
                    </div>
                  </div>
                  <span className="tabular text-right font-semibold sm:order-4">
                    {formatMoney(Number.isNaN(l.q) || Number.isNaN(l.r) ? 0 : lineAmount(l.q, l.r))}
                  </span>
                  <div className="col-span-2 flex items-center justify-end gap-2 sm:contents">
                    <input
                      aria-label={`Delivered quantity of ${item?.name}`}
                      inputMode="decimal"
                      value={l.qty}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setLine(l.itemId, { qty: e.target.value.replace(/[^\d.]/g, "") })}
                      className={cn(
                        "tabular h-10 w-24 rounded-lg border bg-surface px-2.5 text-right text-base focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none sm:order-2 sm:w-full sm:text-sm",
                        bad.has(l.itemId) ? "border-danger bg-danger-soft" : changed ? "border-accent bg-accent-soft/60" : "border-border",
                      )}
                    />
                    <div className="sm:order-3 sm:flex sm:justify-end">
                      <RateInput
                        aria-label={`Rate of ${item?.name}`}
                        value={l.rate}
                        onChange={(e) => setLine(l.itemId, { rate: e.target.value.replace(/[^\d.]/g, "") })}
                        invalid={bad.has(l.itemId)}
                      />
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${item?.name}`}
                      onClick={() => (l.ordered !== null ? setLine(l.itemId, { qty: "0" }) : set({ lines: draft.lines.filter((x) => x.itemId !== l.itemId) }))}
                      className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-danger sm:order-5"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex items-center gap-2">
            <div className="min-w-0 flex-1 sm:max-w-xs">
              <Select aria-label="Add an item" value={adding} onChange={(e) => addItem(e.target.value)}>
                <option value="">Add an item…</option>
                {notInvoiced.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </Select>
            </div>
            <Plus className="size-4 text-muted" />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Note on the invoice" htmlFor="inv-notes">
            <Textarea id="inv-notes" rows={3} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} />
          </Field>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span className="tabular">{formatMoney(totals.subtotal)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="inv-discount" className="text-muted">
                Discount (₹)
              </label>
              <input
                id="inv-discount"
                inputMode="decimal"
                value={draft.discount}
                placeholder="0"
                onChange={(e) => set({ discount: e.target.value.replace(/[^\d.]/g, "") })}
                className="tabular h-9 w-28 rounded-lg border border-border bg-surface px-2.5 text-right focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
              />
            </div>
            {totals.roundOff ? (
              <div className="flex justify-between text-muted">
                <span>Round off</span>
                <span className="tabular">{formatMoney(totals.roundOff)}</span>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
              <span>Total</span>
              <span className="tabular">{formatMoney(totals.total)}</span>
            </div>
          </div>
        </CardBody>
      </Card>

      {state.message && !state.ok ? <FormMessage state={state} /> : null}

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 lg:bottom-4">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-foreground px-4 py-3 text-background shadow-lg">
          <div className="min-w-0 flex-1">
            <div className="tabular text-sm font-semibold">{formatMoney(totals.total)}</div>
            <div className="truncate text-xs opacity-75">
              {parsed.filter((l) => l.q > 0).length} items · {draft.paymentType === "cash" ? (draft.paidNow ? "Cash, paid" : "Cash, not paid yet") : "Credit"}
            </div>
          </div>
          <Button type="button" onClick={submit} disabled={pending}>
            {pending ? <LoaderCircle className="animate-spin" /> : <ReceiptText />} {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
