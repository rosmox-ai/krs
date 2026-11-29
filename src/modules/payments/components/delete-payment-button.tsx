"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { deletePaymentAction } from "../actions";

export function DeletePaymentButton({ paymentId }: { paymentId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <>
      <button
        type="button"
        aria-label="Remove payment"
        disabled={pending}
        onClick={() => {
          if (!confirm("Remove this payment? The customer's balance goes up again.")) return;
          startTransition(async () => {
            const res = await deletePaymentAction(paymentId);
            if (!res.ok) setError(res.message);
          });
        }}
        className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger"
      >
        <Trash2 className="size-4" />
      </button>
      {error ? <span className="text-xs text-danger">{error}</span> : null}
    </>
  );
}
