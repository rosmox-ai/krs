"use client";

import { Check, CheckCheck, LoaderCircle, PackageCheck, Truck, X } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/forms";

import { confirmAllNewAction, setOrderStatusAction } from "../actions";
import { canMoveTo, orderFlow } from "../rules";
import type { OrderStatus } from "../schema";

const nextLabel: Partial<Record<OrderStatus, { label: string; icon: typeof Check }>> = {
  confirmed: { label: "Confirm order", icon: Check },
  packed: { label: "Mark packed", icon: PackageCheck },
  dispatched: { label: "Send out", icon: Truck },
  delivered: { label: "Mark delivered", icon: CheckCheck },
};

function useRun() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const run = (fn: () => Promise<FormState>) =>
    startTransition(async () => {
      const res = await fn();
      setError(res.ok ? undefined : res.message);
    });
  return { pending, error, run };
}

/** Move an order to its next step, jump to delivered, or cancel. */
export function OrderStatusActions({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const { pending, error, run } = useRun();
  const next = orderFlow[orderFlow.indexOf(status) + 1];
  if (!next || !canMoveTo(status, next)) return null;
  const primary = nextLabel[next]!;
  const Icon = primary.icon;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="lg" disabled={pending} onClick={() => run(() => setOrderStatusAction(orderId, next))}>
          {pending ? <LoaderCircle className="animate-spin" /> : <Icon />} {primary.label}
        </Button>
        {next !== "delivered" ? (
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled={pending}
            onClick={() => run(() => setOrderStatusAction(orderId, "delivered"))}
          >
            <CheckCheck /> Mark delivered
          </Button>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="lg"
          disabled={pending}
          className="text-danger hover:bg-danger-soft"
          onClick={() => {
            if (confirm("Cancel this order?")) run(() => setOrderStatusAction(orderId, "cancelled"));
          }}
        >
          <X /> Cancel order
        </Button>
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}

/** Small "Confirm" button on an inbox row. */
export function QuickConfirmButton({ orderId }: { orderId: string }) {
  const { pending, run } = useRun();
  return (
    <Button
      type="button"
      variant="soft"
      size="sm"
      disabled={pending}
      onClick={() => run(() => setOrderStatusAction(orderId, "confirmed"))}
    >
      {pending ? <LoaderCircle className="animate-spin" /> : <Check />} Confirm
    </Button>
  );
}

export function ConfirmAllButton({ date, count }: { date: string; count: number }) {
  const { pending, run } = useRun();
  return (
    <Button type="button" variant="secondary" disabled={pending} onClick={() => run(() => confirmAllNewAction(date))}>
      {pending ? <LoaderCircle className="animate-spin" /> : <CheckCheck />} Confirm all new ({count})
    </Button>
  );
}
