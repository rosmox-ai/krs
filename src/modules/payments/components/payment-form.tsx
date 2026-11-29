"use client";

import { useActionState } from "react";

import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { Field, Input, Select } from "@/components/ui/input";
import type { IsoDate } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { emptyFormState } from "@/lib/forms";

import { recordPaymentAction } from "../actions";
import { paymentModeLabel, paymentModes } from "../schema";

export function PaymentForm({
  customers,
  today,
  defaultCustomerId,
}: {
  customers: { id: string; name: string; balance: number }[];
  today: IsoDate;
  defaultCustomerId?: string;
}) {
  const [state, action] = useActionState(recordPaymentAction, emptyFormState);
  const e = state.errors ?? {};
  return (
    <Card>
      <CardHeader title="Record a payment" description="Money received from a customer." />
      <CardBody className="pt-3">
        <form action={action} key={state.ok ? state.message : "form"} className="space-y-3">
          <Field label="Customer" htmlFor="pay-customer" error={e.customerId}>
            <Select id="pay-customer" name="customerId" defaultValue={defaultCustomerId ?? ""} required>
              <option value="" disabled>
                Choose a customer
              </option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.balance > 0 ? ` · owes ${formatMoney(c.balance)}` : ""}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (₹)" htmlFor="pay-amount" error={e.amount}>
              <Input id="pay-amount" name="amount" inputMode="decimal" required aria-invalid={!!e.amount} />
            </Field>
            <Field label="Date" htmlFor="pay-date" error={e.date}>
              <Input id="pay-date" name="date" type="date" defaultValue={today} max={today} required />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Paid by" htmlFor="pay-mode" error={e.mode}>
              <Select id="pay-mode" name="mode" defaultValue="upi">
                {paymentModes.map((m) => (
                  <option key={m} value={m}>
                    {paymentModeLabel[m]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Reference" htmlFor="pay-ref" hint="UPI / cheque no.">
              <Input id="pay-ref" name="reference" />
            </Field>
          </div>
          <Field label="Note" htmlFor="pay-notes">
            <Input id="pay-notes" name="notes" />
          </Field>
          <FormMessage state={state} />
          <SubmitButton className="w-full">Save payment</SubmitButton>
        </form>
      </CardBody>
    </Card>
  );
}
