"use client";

import { KeyRound, Plus, Smartphone } from "lucide-react";
import { useActionState, useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { Field, Input } from "@/components/ui/input";
import { emptyFormState } from "@/lib/forms";
import type { User } from "@/modules/users/schema";

import { addLoginAction, resetPinAction, setLoginActiveAction } from "../actions";

type Login = Omit<User, "pinHash">;

function AddLoginForm({ customerId, onDone }: { customerId: string; onDone: () => void }) {
  const [state, action] = useActionState(addLoginAction.bind(null, customerId), emptyFormState);
  const e = state.errors ?? {};
  if (state.ok) {
    return (
      <div className="space-y-2">
        <FormMessage state={state} />
        <Button type="button" variant="secondary" size="sm" onClick={onDone}>
          Done
        </Button>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-3 rounded-lg border border-brand/30 bg-brand-soft/30 p-3 sm:p-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Name" htmlFor="login-name" error={e.name}>
          <Input id="login-name" name="name" autoFocus required />
        </Field>
        <Field label="Phone" htmlFor="login-phone" error={e.phone}>
          <Input id="login-phone" name="phone" type="tel" inputMode="numeric" maxLength={10} required />
        </Field>
        <Field label="4-digit PIN" htmlFor="login-pin" error={e.pin}>
          <Input id="login-pin" name="pin" inputMode="numeric" maxLength={4} required autoComplete="off" />
        </Field>
      </div>
      <div className="flex gap-2">
        <SubmitButton size="sm">Add login</SubmitButton>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function LoginRow({ customerId, login }: { customerId: string; login: Login }) {
  const [resetting, setResetting] = useState(false);
  const [pending, startTransition] = useTransition();
  const [state, action] = useActionState(resetPinAction.bind(null, customerId, login.id), emptyFormState);

  return (
    <li className="rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-muted">
          <Smartphone className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate font-medium">{login.name}</span>
            {!login.active ? <Badge>Blocked</Badge> : null}
          </div>
          <div className="tabular text-sm text-muted">{login.phone}</div>
        </div>
        <div className="flex gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => setResetting((v) => !v)}>
            <KeyRound /> PIN
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => startTransition(() => setLoginActiveAction(customerId, login.id, !login.active))}
            className={login.active ? "text-danger" : undefined}
          >
            {login.active ? "Block" : "Allow"}
          </Button>
        </div>
      </div>
      {resetting ? (
        <form action={action} className="mt-3 flex flex-wrap items-end gap-2 border-t border-border pt-3">
          {state.ok ? (
            <FormMessage state={state} />
          ) : (
            <>
              <Field label="New 4-digit PIN" htmlFor={`pin-${login.id}`} error={state.errors?.pin}>
                <Input id={`pin-${login.id}`} name="pin" inputMode="numeric" maxLength={4} autoComplete="off" className="w-32" autoFocus />
              </Field>
              <SubmitButton size="md">Change PIN</SubmitButton>
            </>
          )}
        </form>
      ) : null}
    </li>
  );
}

export function LoginsCard({ customerId, logins }: { customerId: string; logins: Login[] }) {
  const [adding, setAdding] = useState(false);
  return (
    <Card>
      <CardHeader
        title="Ordering logins"
        description="People who order on the website with a phone number and PIN."
        action={
          !adding ? (
            <Button type="button" variant="soft" size="sm" onClick={() => setAdding(true)}>
              <Plus /> Add
            </Button>
          ) : null
        }
      />
      <CardBody className="space-y-2 pt-3">
        {adding ? <AddLoginForm customerId={customerId} onDone={() => setAdding(false)} /> : null}
        {logins.length === 0 && !adding ? (
          <p className="text-sm text-muted">
            No logins yet. You can still take this customer&apos;s orders yourself.
          </p>
        ) : (
          <ul className="space-y-2">
            {logins.map((l) => (
              <LoginRow key={l.id} customerId={customerId} login={l} />
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
