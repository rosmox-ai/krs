"use client";

import { CheckCircle2, CircleAlert, LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";

import type { FormState } from "@/lib/forms";

import { Button } from "./button";

/** Submit button that shows a spinner while its form is saving. */
export function SubmitButton({ children, ...props }: ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || props.disabled} {...props}>
      {pending ? <LoaderCircle className="animate-spin" /> : null}
      {children}
    </Button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  const Icon = state.ok ? CheckCircle2 : CircleAlert;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={
        state.ok
          ? "flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2 text-sm text-success"
          : "flex items-center gap-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
      }
    >
      <Icon className="size-4 shrink-0" />
      {state.message}
    </p>
  );
}
