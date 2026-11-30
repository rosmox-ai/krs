import { Check, X } from "lucide-react";

import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { formatMoney, formatQty } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { OrderDetailLine } from "../queries";
import { orderFlow } from "../rules";
import type { OrderStatus } from "../schema";
import { orderStatusLabel } from "../status";

const timeFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

export function formatDateTime(iso: string) {
  return timeFmt.format(new Date(iso));
}

/** Steps from placed to delivered, with when each happened. */
export function OrderProgress({
  status,
  history,
}: {
  status: OrderStatus;
  history: { status: OrderStatus; at: string; by?: string }[];
}) {
  if (status === "cancelled") {
    const at = history.findLast((h) => h.status === "cancelled");
    return (
      <div className="flex items-center gap-3 rounded-lg bg-surface-muted p-3 text-sm">
        <span className="flex size-8 items-center justify-center rounded-full bg-danger-soft text-danger">
          <X className="size-4" />
        </span>
        <span>
          <span className="font-medium">Cancelled</span>
          {at ? <span className="text-muted"> · {formatDateTime(at.at)}{at.by ? ` by ${at.by}` : ""}</span> : null}
        </span>
      </div>
    );
  }
  const current = orderFlow.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-1">
      {orderFlow.map((step, i) => {
        const done = i <= current;
        const at = history.findLast((h) => h.status === step);
        return (
          <li key={step} className="relative flex flex-col items-center text-center">
            {i > 0 ? (
              <span
                className={cn(
                  "absolute top-4 right-1/2 -z-0 h-0.5 w-full",
                  done ? "bg-brand" : "bg-border",
                )}
              />
            ) : null}
            <span
              className={cn(
                "relative z-10 flex size-8 items-center justify-center rounded-full border-2 text-xs font-semibold",
                done ? "border-brand bg-brand text-brand-foreground" : "border-border bg-surface text-muted",
                i === current && "ring-4 ring-brand/20",
              )}
            >
              {done ? <Check className="size-4" /> : i + 1}
            </span>
            <span className={cn("mt-1.5 text-xs leading-tight", done ? "font-medium" : "text-muted")}>
              {orderStatusLabel[step]}
            </span>
            {at ? <span className="hidden text-[11px] text-muted sm:block">{formatDateTime(at.at)}</span> : null}
          </li>
        );
      })}
    </ol>
  );
}

export function OrderLinesCard({
  lines,
  total,
  note,
  showPrices = true,
}: {
  lines: OrderDetailLine[];
  total: number;
  note?: string;
  /** Off for customers: only the owner sees rates. */
  showPrices?: boolean;
}) {
  return (
    <Card>
      <CardHeader title={`${lines.length} item${lines.length === 1 ? "" : "s"}`} description={note} />
      <CardBody className="pt-3">
        <ul className="-mx-4 divide-y divide-border sm:-mx-5">
          {lines.map((l) => (
            <li key={l.itemId} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{l.name}</div>
                {showPrices ? (
                  <div className="tabular text-xs text-muted">
                    {formatMoney(l.rate)} / {l.unit}
                  </div>
                ) : null}
              </div>
              <div className="tabular w-20 text-right font-semibold">
                {formatQty(l.qty)} <span className="text-xs font-normal text-muted">{l.unit}</span>
              </div>
              {showPrices ? (
                <div className="tabular hidden w-28 text-right text-sm text-muted sm:block">{formatMoney(l.amount)}</div>
              ) : null}
            </li>
          ))}
        </ul>
        {showPrices ? (
          <>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-sm">
              <span className="text-muted">Estimated total</span>
              <span className="tabular text-base font-semibold">{formatMoney(total)}</span>
            </div>
            <p className="mt-1 text-xs text-muted">The invoice shows the final amount for what is delivered.</p>
          </>
        ) : null}
      </CardBody>
    </Card>
  );
}
