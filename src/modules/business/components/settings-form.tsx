"use client";

import { RotateCcw } from "lucide-react";
import { useActionState, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { Field, Input, Textarea } from "@/components/ui/input";
import { emptyFormState, type FormState } from "@/lib/forms";

import { resetDemoDataAction, saveBusinessAction } from "../actions";
import type { Business } from "../schema";

export function SettingsForm({
  business,
  nextInvoiceNumber,
  financialYear,
}: {
  business: Business;
  nextInvoiceNumber: number;
  financialYear: string;
}) {
  const [state, action] = useActionState(saveBusinessAction, emptyFormState);
  const e = state.errors ?? {};
  const [prefix, setPrefix] = useState(business.invoicePrefix);
  const [next, setNext] = useState(String(nextInvoiceNumber));

  return (
    <form action={action} className="space-y-5">
      <Card>
        <CardHeader title="Business" description="Shown at the top of the app and on every invoice." />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Short name" htmlFor="name" error={e.name} hint="Shown in the app header">
            <Input id="name" name="name" defaultValue={business.name} required />
          </Field>
          <Field label="Tagline" htmlFor="tagline">
            <Input id="tagline" name="tagline" defaultValue={business.tagline} />
          </Field>
          <Field label="Full name on invoices" htmlFor="legalName" className="sm:col-span-2">
            <Input id="legalName" name="legalName" defaultValue={business.legalName} />
          </Field>
          <Field label="Address" htmlFor="address" className="sm:col-span-2">
            <Textarea id="address" name="address" defaultValue={business.address} rows={2} />
          </Field>
          <Field label="Phone numbers" htmlFor="phones" error={e.phones} hint="Separate with commas">
            <Input id="phones" name="phones" defaultValue={business.phones.join(", ")} />
          </Field>
          <Field label="Email" htmlFor="email" error={e.email}>
            <Input id="email" name="email" type="email" defaultValue={business.email} />
          </Field>
          <Field label="Registration name" htmlFor="taxIdLabel" hint="e.g. PAN No">
            <Input id="taxIdLabel" name="taxIdLabel" defaultValue={business.taxIdLabel ?? "PAN No"} />
          </Field>
          <Field label="Registration number" htmlFor="taxId" hint="Leave blank to hide it">
            <Input id="taxId" name="taxId" defaultValue={business.taxId} />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Invoices and orders" />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Invoice prefix" htmlFor="invoicePrefix" error={e.invoicePrefix}>
            <Input id="invoicePrefix" name="invoicePrefix" value={prefix} onChange={(ev) => setPrefix(ev.target.value)} />
          </Field>
          <Field
            label="Next invoice number"
            htmlFor="nextInvoiceNumber"
            error={e.nextInvoiceNumber}
            hint={`Next invoice: ${prefix}-${financialYear.replace("-", "/")}/${next || "…"}`}
          >
            <Input id="nextInvoiceNumber" name="nextInvoiceNumber" inputMode="numeric" value={next} onChange={(ev) => setNext(ev.target.value.replace(/\D/g, ""))} />
          </Field>
          <Field label="Order prefix" htmlFor="orderPrefix" error={e.orderPrefix}>
            <Input id="orderPrefix" name="orderPrefix" defaultValue={business.orderPrefix} />
          </Field>
          <Field
            label="Warn before a price list ends (days)"
            htmlFor="priceExpiryWarningDays"
            error={e.priceExpiryWarningDays}
          >
            <Input id="priceExpiryWarningDays" name="priceExpiryWarningDays" inputMode="numeric" defaultValue={business.priceExpiryWarningDays} />
          </Field>
          <Field label="Invoice footer" htmlFor="invoiceFooter" className="sm:col-span-2" hint="Bank details, payment terms… (printed at the bottom)">
            <Textarea id="invoiceFooter" name="invoiceFooter" defaultValue={business.invoiceFooter ?? ""} rows={3} />
          </Field>
        </CardBody>
      </Card>

      <FormMessage state={state} />
      <SubmitButton size="lg">Save settings</SubmitButton>
    </form>
  );
}

export function ResetDemoCard() {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<FormState>({});
  return (
    <Card className="border-warning/30">
      <CardHeader
        title="Demo data"
        description="Puts back the sample customers, orders and invoices, with dates moved to today. Everything changed during the demo is lost."
      />
      <CardBody className="flex flex-wrap items-center gap-3 pt-3">
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() => {
            if (!confirm("Reset all demo data? Changes made during the demo will be lost.")) return;
            startTransition(async () => setState(await resetDemoDataAction()));
          }}
        >
          <RotateCcw /> Reset demo data
        </Button>
        <FormMessage state={state} />
      </CardBody>
    </Card>
  );
}
