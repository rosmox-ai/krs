"use client";

import { CircleAlert, CircleCheck, CircleHelp, LoaderCircle, Send, Sparkles, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FormMessage } from "@/components/ui/form";
import { Select, Textarea } from "@/components/ui/input";
import { addDays, type IsoDate } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import type { FormState } from "@/lib/forms";
import { cn } from "@/lib/utils";
import type { ItemRow } from "@/modules/catalog/queries";
import { pickPriceList, resolveRate } from "@/modules/pricing/rules";
import type { PriceList } from "@/modules/pricing/schema";

import { createOrderAction } from "../actions";
import { parseOrderText, type ParsedLine } from "../parse-order-text";
import { isValidQty, mergeLines } from "../rules";
import { DeliveryFields, type CustomerOption, type DeliveryValue } from "./delivery-fields";

type Row = ParsedLine & { key: number; chosenId: string; qtyText: string; remember: boolean };

const sample = `Good morning
1. Onion 10kg
2. Tomato - 5 kg
Bhindi 3 kgs
coriander 500g
eggs 2 dozen
Please deliver before 7am`;

/** Paste a WhatsApp order message, check what was understood, create the order. */
export function PasteOrder({
  customers,
  items,
  priceLists,
  today,
}: {
  customers: CustomerOption[];
  items: ItemRow[];
  priceLists: PriceList[];
  today: IsoDate;
}) {
  const [delivery, setDelivery] = useState<DeliveryValue>({
    customerId: "",
    locationId: "",
    deliveryDate: addDays(today, 1),
  });
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [other, setOther] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();

  const itemById = new Map(items.map((i) => [i.id, i]));
  const list = pickPriceList(priceLists, delivery.customerId, delivery.deliveryDate);

  function read(value = text) {
    const result = parseOrderText(value, items);
    setRows(
      result.lines.map((l, key) => ({
        ...l,
        key,
        chosenId: l.itemId ?? "",
        qtyText: l.qty === null ? "" : String(l.qty),
        remember: true,
      })),
    );
    setOther(result.other);
  }

  function update(key: number, patch: Partial<Row>) {
    setRows((rs) => rs?.map((r) => (r.key === key ? { ...r, ...patch } : r)) ?? null);
  }

  const active = (rows ?? []).filter((r) => r.chosenId);
  const problems = active.filter((r) => {
    const item = itemById.get(r.chosenId);
    return !item || !isValidQty(Number(r.qtyText), item.allowDecimal);
  });
  const unmatched = (rows ?? []).filter((r) => !r.chosenId).length;
  const total = active.reduce((sum, r) => {
    const item = itemById.get(r.chosenId);
    return item ? sum + resolveRate(item, list).rate * (Number(r.qtyText) || 0) : sum;
  }, 0);

  function submit() {
    if (problems.length) {
      setState({ message: "Enter a quantity for every highlighted item, or skip it." });
      return;
    }
    const lines = mergeLines(active.map((r) => ({ itemId: r.chosenId, qty: Number(r.qtyText) })));
    // Names the owner matched by hand are remembered for next time.
    const learn = active
      .filter((r) => r.remember && r.chosenId !== r.itemId && r.text)
      .map((r) => ({ itemId: r.chosenId, alias: r.text }));
    startTransition(async () => {
      const res = await createOrderAction(
        { ...delivery, notes, lines },
        { source: "whatsapp", learn },
      );
      setState(res ?? {});
    });
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="1. Who is it for?" />
        <CardBody className="pt-3">
          <DeliveryFields
            customers={customers}
            value={delivery}
            onChange={setDelivery}
            today={today}
            showCustomer
            allowPast
            errors={state.errors}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="2. Paste the message"
          description="Copy the order from WhatsApp and paste it here. One item per line works best."
        />
        <CardBody className="space-y-3 pt-3">
          <Textarea
            aria-label="Order message"
            value={text}
            rows={8}
            placeholder={sample}
            onChange={(e) => setText(e.target.value)}
            onPaste={(e) => {
              const pasted = e.clipboardData.getData("text");
              // Read right away when the box was empty.
              if (!text.trim()) setTimeout(() => read(pasted), 0);
            }}
            className="font-mono text-sm"
          />
          <Button type="button" variant={rows ? "secondary" : "primary"} onClick={() => read()} disabled={!text.trim()}>
            <Sparkles /> {rows ? "Read again" : "Read items"}
          </Button>
        </CardBody>
      </Card>

      {rows ? (
        <Card>
          <CardHeader
            title="3. Check the items"
            description={`${active.length} item${active.length === 1 ? "" : "s"} found${
              unmatched ? ` · ${unmatched} not recognised` : ""
            }. Fix anything that looks wrong.`}
          />
          <CardBody className="pt-3">
            {rows.length === 0 ? (
              <p className="text-sm text-muted">No items found in this message.</p>
            ) : (
              <ul className="-mx-4 divide-y divide-border sm:-mx-5">
                {rows.map((r) => {
                  const item = itemById.get(r.chosenId);
                  const bad = Boolean(item) && !isValidQty(Number(r.qtyText), item!.allowDecimal);
                  const changed = r.chosenId && r.chosenId !== r.itemId;
                  const tone = !r.chosenId
                    ? "danger"
                    : r.match === "exact" && !changed
                      ? "success"
                      : "warning";
                  const Icon = tone === "success" ? CircleCheck : tone === "warning" ? CircleHelp : CircleAlert;
                  return (
                    <li key={r.key} className={cn("px-4 py-3 sm:px-5", !r.chosenId && "bg-surface-muted/60")}>
                      <div className="mb-2 flex items-center gap-2 text-sm">
                        <Icon
                          className={cn(
                            "size-4 shrink-0",
                            tone === "success" ? "text-success" : tone === "warning" ? "text-warning" : "text-danger",
                          )}
                        />
                        <span className="min-w-0 flex-1 truncate font-mono text-muted">{r.raw}</span>
                        {tone === "warning" && !changed ? <Badge tone="warning">Check</Badge> : null}
                        {!r.chosenId ? <Badge tone="danger">Not found</Badge> : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="min-w-48 flex-1">
                          <Select
                            aria-label={`Item for "${r.raw}"`}
                            value={r.chosenId}
                            onChange={(e) => update(r.key, { chosenId: e.target.value })}
                          >
                            <option value="">Skip this line</option>
                            {items.map((i) => (
                              <option key={i.id} value={i.id}>
                                {i.name}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            aria-label={`Quantity for "${r.raw}"`}
                            inputMode="decimal"
                            value={r.qtyText}
                            onChange={(e) => update(r.key, { qtyText: e.target.value.replace(/[^\d.]/g, "") })}
                            placeholder="Qty"
                            disabled={!r.chosenId}
                            className={cn(
                              "tabular h-11 w-20 rounded-lg border bg-surface px-2 text-right text-base focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none disabled:opacity-50 sm:text-sm",
                              bad ? "border-danger bg-danger-soft" : "border-border",
                            )}
                          />
                          <span className="w-10 text-sm text-muted">{item?.unitSymbol}</span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Remove line"
                          onClick={() => setRows((rs) => rs?.filter((x) => x.key !== r.key) ?? null)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                      {changed && r.text ? (
                        <label className="mt-2 flex items-center gap-2 text-sm text-muted">
                          <input
                            type="checkbox"
                            checked={r.remember}
                            onChange={(e) => update(r.key, { remember: e.target.checked })}
                            className="size-4 accent-[var(--brand)]"
                          />
                          Remember “{r.text}” as {item?.name}
                        </label>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}

            {other.length ? (
              <div className="mt-4 rounded-lg bg-surface-muted p-3 text-sm">
                <div className="mb-1 font-medium">Other lines (not items)</div>
                <ul className="space-y-0.5 text-muted">
                  {other.map((o, i) => (
                    <li key={i}>“{o}”</li>
                  ))}
                </ul>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mt-1 -ml-2"
                  onClick={() => setNotes((n) => [n, ...other].filter(Boolean).join("\n"))}
                >
                  Add to the order note
                </Button>
              </div>
            ) : null}

            <div className="mt-4">
              <label htmlFor="paste-notes" className="mb-1.5 block text-sm font-medium">
                Note
              </label>
              <Textarea id="paste-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
            </div>
          </CardBody>
        </Card>
      ) : null}

      {state.message && !state.ok ? <FormMessage state={state} /> : null}

      {rows ? (
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 lg:bottom-4">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-foreground px-4 py-3 text-background shadow-lg">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">
                {active.length} item{active.length === 1 ? "" : "s"}
              </div>
              <div className="tabular truncate text-xs opacity-75">
                {delivery.customerId ? `About ${formatMoney(total)}` : "Choose the customer above"}
              </div>
            </div>
            <Button
              type="button"
              onClick={submit}
              disabled={pending || active.length === 0 || !delivery.locationId}
            >
              {pending ? <LoaderCircle className="animate-spin" /> : <Send />} Create order
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
