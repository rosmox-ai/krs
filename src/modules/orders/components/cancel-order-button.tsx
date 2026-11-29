"use client";

import { LoaderCircle, X } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

import type { FormState } from "@/lib/forms";

/** Asks first, then runs the given cancel action. */
export function CancelOrderButton({
  action,
  label = "Cancel order",
}: {
  action: () => Promise<FormState>;
  label?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div>
      <Button
        type="button"
        variant="ghost"
        disabled={pending}
        className="text-danger hover:bg-danger-soft"
        onClick={() => {
          if (!confirm(`${label}?`)) return;
          startTransition(async () => {
            const res = await action();
            if (!res.ok) setError(res.message);
          });
        }}
      >
        {pending ? <LoaderCircle className="animate-spin" /> : <X />} {label}
      </Button>
      {error ? <p className="mt-1 text-sm text-danger">{error}</p> : null}
    </div>
  );
}
