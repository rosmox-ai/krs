"use client";

import { Check, CheckCheck, LayoutGrid, ListChecks, LoaderCircle, PackageCheck, Printer, Rows3 } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import type { IsoDate } from "@/lib/dates";
import { formatDay, formatQty } from "@/lib/format";
import { cn } from "@/lib/utils";

import { markLocationPackedAction, setPackedAction } from "../actions";
import type { OrderSheet, SheetCell, SheetColumn } from "../sheet";
import { OrderStatusBadge } from "./order-status-badge";

type View = "sheet" | "locations" | "items";
type Tick = { locationId: string; itemIds: string[]; packed: boolean };

const key = (locationId: string, itemId: string) => `${locationId}|${itemId}`;

/** Packing state with instant feedback; the server confirms in the background. */
function usePacking(sheet: OrderSheet, date: IsoDate) {
  const saved = new Map<string, boolean>();
  for (const row of sheet.rows) {
    for (const [loc, cell] of Object.entries(row.cells)) saved.set(key(loc, row.itemId), cell.packed);
  }
  const [packed, applyTick] = useOptimistic(saved, (state, tick: Tick) => {
    const next = new Map(state);
    for (const itemId of tick.itemIds) next.set(key(tick.locationId, itemId), tick.packed);
    return next;
  });
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function tick(locationId: string, itemIds: string[], value: boolean) {
    startTransition(async () => {
      applyTick({ locationId, itemIds, packed: value });
      const res = await setPackedAction(date, locationId, itemIds, value);
      setError(res.ok ? undefined : res.message);
    });
  }
  const isPacked = (locationId: string, itemId: string) => packed.get(key(locationId, itemId)) ?? false;
  return { tick, isPacked, error };
}

function columnProgress(sheet: OrderSheet, col: SheetColumn, isPacked: (l: string, i: string) => boolean) {
  const items = sheet.rows.filter((r) => r.cells[col.locationId]);
  const done = items.filter((r) => isPacked(col.locationId, r.itemId)).length;
  return { items, done, total: items.length };
}

function MarkPackedButton({ date, column }: { date: IsoDate; column: SheetColumn }) {
  const [pending, startTransition] = useTransition();
  const needs = column.orders.some((o) => o.status === "placed" || o.status === "confirmed");
  if (!needs) return null;
  return (
    <Button
      type="button"
      size="sm"
      disabled={pending}
      onClick={() => startTransition(async () => void (await markLocationPackedAction(date, column.locationId)))}
    >
      {pending ? <LoaderCircle className="animate-spin" /> : <PackageCheck />} Mark packed
    </Button>
  );
}

export function OrderSheetView({
  sheet,
  date,
  businessName,
}: {
  sheet: OrderSheet;
  date: IsoDate;
  businessName: string;
}) {
  const [view, setView] = useState<View>("sheet");
  const [printAll, setPrintAll] = useState(false);
  const { tick, isPacked, error } = usePacking(sheet, date);
  const packedCount = sheet.rows.reduce(
    (s, r) => s + Object.keys(r.cells).filter((loc) => isPacked(loc, r.itemId)).length,
    0,
  );

  const views: { id: View; label: string; icon: typeof LayoutGrid }[] = [
    { id: "sheet", label: "Sheet", icon: LayoutGrid },
    { id: "locations", label: "By location", icon: ListChecks },
    { id: "items", label: "By item", icon: Rows3 },
  ];

  return (
    <>
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-border bg-surface p-0.5">
          {views.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setView(v.id)}
              aria-pressed={view === v.id}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium",
                view === v.id ? "bg-brand-soft text-brand-strong" : "text-muted hover:text-foreground",
              )}
            >
              <v.icon className="size-4" /> {v.label}
            </button>
          ))}
        </div>
        <span className="text-sm text-muted">
          <span className="tabular font-medium text-foreground">
            {packedCount}/{sheet.cellCount}
          </span>{" "}
          packed
        </span>
        <div className="ml-auto flex items-center gap-3">
          <label className="hidden items-center gap-2 text-sm text-muted sm:flex">
            <input
              type="checkbox"
              checked={printAll}
              onChange={(e) => setPrintAll(e.target.checked)}
              className="size-4 accent-[var(--brand)]"
            />
            Print all items
          </label>
          <Button type="button" variant="secondary" onClick={() => window.print()}>
            <Printer /> Print
          </Button>
        </div>
      </div>
      {error ? <p className="no-print mb-3 text-sm text-danger">{error}</p> : null}

      {/* Printed heading, like the paper book. */}
      <div className="mb-2 hidden text-center print:block">
        <div className="text-base font-bold uppercase">{businessName}</div>
        <div className="text-sm font-semibold">DAILY ORDER BOOK · {formatDay(date)} ({date.split("-").reverse().join("-")})</div>
      </div>

      <div className={cn(view !== "sheet" && "hidden print:block")}>
        <SheetGrid sheet={sheet} date={date} isPacked={isPacked} tick={tick} printAll={printAll} />
      </div>
      {view === "locations" ? (
        <div className="no-print">
          <ByLocation sheet={sheet} date={date} isPacked={isPacked} tick={tick} />
        </div>
      ) : null}
      {view === "items" ? (
        <div className="no-print">
          <ByItem sheet={sheet} isPacked={isPacked} />
        </div>
      ) : null}
    </>
  );
}

type GridProps = {
  sheet: OrderSheet;
  date: IsoDate;
  isPacked: (locationId: string, itemId: string) => boolean;
  tick: (locationId: string, itemIds: string[], packed: boolean) => void;
};

function SheetGrid({ sheet, date, isPacked, tick, printAll }: GridProps & { printAll: boolean }) {
  const ordered = new Map(sheet.rows.map((r) => [r.itemId, r]));
  // On screen: ordered items only. In print, optionally every item (blank rows to write in).
  const printRows = printAll ? sheet.allItems.map((i) => ordered.get(i.itemId) ?? { ...i, cells: {} as Record<string, SheetCell>, total: 0 }) : sheet.rows;

  const head = "border border-border bg-surface-muted px-1 py-1 text-xs font-medium print:border-black print:bg-white";
  const cellBase = "border border-border text-center print:border-black";

  const rowsFor = (rows: typeof printRows, screen: boolean) =>
    rows.map((row, i) => {
      const fromSheet = ordered.get(row.itemId);
      return (
        <tr key={row.itemId} className={cn(screen ? "print:hidden" : "hidden print:table-row", screen && !fromSheet && "hidden", "group")}>
          <td className={cn(cellBase, "sticky left-0 z-10 w-8 bg-surface px-1 text-xs text-muted print:static print:text-black")}>{i + 1}</td>
          <td className={cn(cellBase, "sticky left-8 z-10 bg-surface px-2 py-1 text-left whitespace-nowrap group-hover:bg-surface-muted print:static print:py-0 print:text-[10px]")}>
            <span className="font-medium">{row.name}</span>
            <span className="ml-1 text-xs text-muted print:hidden">{row.unit}</span>
          </td>
          {sheet.columns.map((col) => {
            const cell = row.cells[col.locationId];
            if (!cell) return <td key={col.locationId} className={cn(cellBase, "min-w-12 print:min-w-0")} />;
            const done = isPacked(col.locationId, row.itemId);
            return (
              <td key={col.locationId} className={cn(cellBase, "min-w-12 p-0 print:min-w-0")}>
                {screen ? (
                  <button
                    type="button"
                    aria-label={`${row.name} for ${col.locationName}: ${formatQty(cell.qty)} ${row.unit}, ${done ? "packed" : "not packed"}`}
                    aria-pressed={done}
                    onClick={() => tick(col.locationId, [row.itemId], !done)}
                    className={cn(
                      "tabular flex h-9 w-full items-center justify-center gap-0.5 px-1 text-sm font-semibold transition-colors",
                      done ? "bg-success-soft text-success" : "hover:bg-brand-soft",
                    )}
                  >
                    {done ? <Check className="size-3.5 shrink-0" /> : null}
                    {formatQty(cell.qty)}
                  </button>
                ) : (
                  <span className="tabular text-[10px] font-semibold">
                    {formatQty(cell.qty)}
                    {done ? " ✓" : ""}
                  </span>
                )}
              </td>
            );
          })}
          <td className={cn(cellBase, "tabular sticky right-0 z-10 bg-surface-muted px-2 font-bold print:static print:bg-white print:text-[10px]")}>
            {row.total ? formatQty(row.total) : ""}
          </td>
        </tr>
      );
    });

  if (sheet.columns.length === 0) {
    return (
      <Card>
        <CardBody className="py-10 text-center text-sm text-muted">
          No orders for {formatDay(date)} yet.{" "}
          <Link href="/admin/orders/new" className="font-medium text-brand underline">
            Add an order
          </Link>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="sheet-scroll max-h-[calc(100dvh-13rem)] overflow-auto rounded-lg border border-border bg-surface print:max-h-none print:overflow-visible print:rounded-none print:border-0">
      <table className="w-max min-w-full border-collapse text-sm print:w-full">
        <thead className="sticky top-0 z-20 print:static">
          <tr>
            <th className={cn(head, "sticky left-0 z-30 w-8 print:static")}>Sl</th>
            <th className={cn(head, "sticky left-8 z-30 min-w-36 text-left print:static print:min-w-0")}>Particulars</th>
            {sheet.columns.map((col) => (
              <th key={col.locationId} className={cn(head, "h-40 align-bottom print:h-32")}>
                <div className="mx-auto flex h-full items-end justify-center">
                  <span className="max-h-36 overflow-hidden text-left leading-tight [writing-mode:vertical-rl] rotate-180 print:max-h-28 print:text-[9px]">
                    <span className="font-semibold">{col.customerName}</span>
                    <br />
                    <span className="font-normal text-muted print:text-black">{col.locationName}</span>
                  </span>
                </div>
              </th>
            ))}
            <th className={cn(head, "sticky right-0 z-30 px-2 print:static")}>Total</th>
          </tr>
        </thead>
        <tbody>
          {rowsFor(sheet.rows, true)}
          {rowsFor(printRows, false)}
        </tbody>
        <tfoot className="print:hidden">
          <tr>
            <td className={cn(head, "sticky left-0 z-10")} />
            <td className={cn(head, "sticky left-8 z-10 text-left")}>Packed</td>
            {sheet.columns.map((col) => {
              const p = columnProgress(sheet, col, isPacked);
              const all = p.done === p.total;
              return (
                <td key={col.locationId} className={cn(head, "text-center")}>
                  <button
                    type="button"
                    title={all ? "Untick all for this location" : "Tick all for this location"}
                    onClick={() => tick(col.locationId, p.items.map((r) => r.itemId), !all)}
                    className={cn(
                      "tabular inline-flex h-7 items-center rounded-md px-1.5 text-xs font-semibold",
                      all ? "bg-success text-white" : "hover:bg-brand-soft",
                    )}
                  >
                    {all ? <CheckCheck className="size-3.5" /> : `${p.done}/${p.total}`}
                  </button>
                </td>
              );
            })}
            <td className={cn(head, "sticky right-0 z-10")} />
          </tr>
          <tr>
            <td className={cn(head, "sticky left-0 z-10")} />
            <td className={cn(head, "sticky left-8 z-10 text-left")}>Status</td>
            {sheet.columns.map((col) => (
              <td key={col.locationId} className={cn(head, "text-center")}>
                <div className="flex flex-col items-center gap-0.5">
                  {col.orders.map((o) => (
                    <Link key={o.id} href={`/admin/orders/${o.id}`} title={o.number}>
                      <OrderStatusBadge status={o.status} />
                    </Link>
                  ))}
                </div>
              </td>
            ))}
            <td className={cn(head, "sticky right-0 z-10")} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function ByLocation({ sheet, date, isPacked, tick }: GridProps) {
  if (sheet.columns.length === 0) return <SheetGrid sheet={sheet} date={date} isPacked={isPacked} tick={tick} printAll={false} />;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {sheet.columns.map((col) => {
        const p = columnProgress(sheet, col, isPacked);
        const all = p.done === p.total;
        return (
          <Card key={col.locationId}>
            <div className="border-b border-border p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{col.customerName}</div>
                  <div className="truncate text-sm text-muted">
                    {col.locationName}
                    {col.route ? ` · ${col.route}` : ""}
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-1">
                  {col.orders.map((o) => (
                    <OrderStatusBadge key={o.id} status={o.status} />
                  ))}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-success transition-all"
                    style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%` }}
                  />
                </div>
                <span className="tabular text-sm font-medium">
                  {p.done}/{p.total}
                </span>
              </div>
              {col.orders.some((o) => o.notes) ? (
                <p className="mt-2 rounded-md bg-warning-soft px-2 py-1 text-sm text-warning">
                  {col.orders.map((o) => o.notes).filter(Boolean).join(" · ")}
                </p>
              ) : null}
            </div>
            <ul className="divide-y divide-border">
              {p.items.map((row) => {
                const done = isPacked(col.locationId, row.itemId);
                const cell = row.cells[col.locationId];
                return (
                  <li key={row.itemId}>
                    <label className={cn("flex cursor-pointer items-center gap-3 px-4 py-2.5", done && "bg-success-soft/50")}>
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => tick(col.locationId, [row.itemId], !done)}
                        className="size-5 shrink-0 accent-[var(--success)]"
                      />
                      <span className={cn("min-w-0 flex-1 truncate", done && "text-muted line-through")}>{row.name}</span>
                      <span className="tabular font-semibold">
                        {formatQty(cell.qty)} <span className="text-xs font-normal text-muted">{row.unit}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-wrap items-center gap-2 border-t border-border p-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => tick(col.locationId, p.items.map((r) => r.itemId), !all)}
              >
                <CheckCheck /> {all ? "Untick all" : "Tick all"}
              </Button>
              <div className="ml-auto">{all ? <MarkPackedButton date={date} column={col} /> : null}</div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function ByItem({ sheet, isPacked }: Pick<GridProps, "sheet" | "isPacked">) {
  const columnById = new Map(sheet.columns.map((c) => [c.locationId, c]));
  return (
    <Card>
      <ul className="divide-y divide-border">
        {sheet.rows.map((row) => {
          const entries = Object.entries(row.cells);
          const done = entries.filter(([loc]) => isPacked(loc, row.itemId)).length;
          return (
            <li key={row.itemId} className="px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="min-w-0 flex-1 truncate font-semibold">{row.name}</span>
                {done === entries.length ? <Badge tone="success">Packed</Badge> : null}
                <span className="tabular text-lg font-bold">
                  {formatQty(row.total)} <span className="text-sm font-normal text-muted">{row.unit}</span>
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-muted">
                {entries.map(([loc, cell]) => (
                  <span key={loc} className={cn(isPacked(loc, row.itemId) && "text-success")}>
                    {columnById.get(loc)?.locationName} {formatQty(cell.qty)}
                  </span>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
