"use client";

import { MapPin, Pencil, Phone, Plus, Route, User } from "lucide-react";
import { useActionState, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { Field, Input, Toggle } from "@/components/ui/input";
import { emptyFormState } from "@/lib/forms";

import { saveLocationAction } from "../actions";
import type { Location } from "../schema";

function LocationForm({
  customerId,
  location,
  onDone,
}: {
  customerId: string;
  location?: Location;
  onDone: () => void;
}) {
  const [state, action] = useActionState(
    async (prev: typeof emptyFormState, formData: FormData) => {
      const res = await saveLocationAction(customerId, location?.id ?? null, prev, formData);
      if (res.ok) onDone();
      return res;
    },
    emptyFormState,
  );
  const e = state.errors ?? {};
  const p = location?.id ?? "new";

  return (
    <form action={action} className="space-y-3 rounded-lg border border-brand/30 bg-brand-soft/30 p-3 sm:p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Location name" htmlFor={`${p}-name`} error={e.name}>
          <Input id={`${p}-name`} name="name" defaultValue={location?.name} autoFocus required placeholder="e.g. Hebbal branch" />
        </Field>
        <Field label="Route" htmlFor={`${p}-route`} hint="Groups deliveries on the order sheet">
          <Input id={`${p}-route`} name="route" defaultValue={location?.route} placeholder="e.g. North" />
        </Field>
        <Field label="Delivery address" htmlFor={`${p}-address`} className="sm:col-span-2">
          <Input id={`${p}-address`} name="address" defaultValue={location?.address} />
        </Field>
        <Field label="Contact person" htmlFor={`${p}-contact`}>
          <Input id={`${p}-contact`} name="contactName" defaultValue={location?.contactName} />
        </Field>
        <Field label="Contact phone" htmlFor={`${p}-phone`} error={e.phone}>
          <Input id={`${p}-phone`} name="phone" type="tel" inputMode="numeric" defaultValue={location?.phone} />
        </Field>
        {location ? (
          <div className="sm:col-span-2">
            <Toggle
              name="active"
              label="Delivering here"
              description="Turn off to stop orders for this location."
              defaultChecked={location.active}
            />
            {e.active ? <p className="mt-1 text-sm text-danger">{e.active}</p> : null}
          </div>
        ) : null}
      </div>
      {state.message && !state.errors ? <FormMessage state={state} /> : null}
      <div className="flex gap-2">
        <SubmitButton size="sm">{location ? "Save" : "Add location"}</SubmitButton>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function LocationsCard({ customerId, locations }: { customerId: string; locations: Location[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const activeCount = locations.filter((l) => l.active).length;

  return (
    <Card>
      <CardHeader
        title="Delivery locations"
        description={`${activeCount} active. Each location gets its own orders and invoices.`}
        action={
          editing !== "new" ? (
            <Button type="button" variant="soft" size="sm" onClick={() => setEditing("new")}>
              <Plus /> Add
            </Button>
          ) : null
        }
      />
      <CardBody className="space-y-2 pt-3">
        {editing === "new" ? <LocationForm customerId={customerId} onDone={() => setEditing(null)} /> : null}
        <ul className="space-y-2">
          {locations.map((loc) =>
            editing === loc.id ? (
              <li key={loc.id}>
                <LocationForm customerId={customerId} location={loc} onDone={() => setEditing(null)} />
              </li>
            ) : (
              <li key={loc.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-muted">
                  <MapPin className="size-4" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{loc.name}</span>
                    {!loc.active ? <Badge>Not delivering</Badge> : null}
                  </div>
                  {loc.address ? <p className="text-sm text-muted">{loc.address}</p> : null}
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-muted">
                    {loc.contactName ? (
                      <span className="inline-flex items-center gap-1">
                        <User className="size-3.5" /> {loc.contactName}
                      </span>
                    ) : null}
                    {loc.phone ? (
                      <a href={`tel:${loc.phone}`} className="inline-flex items-center gap-1 hover:text-brand">
                        <Phone className="size-3.5" /> {loc.phone}
                      </a>
                    ) : null}
                    {loc.route ? (
                      <span className="inline-flex items-center gap-1">
                        <Route className="size-3.5" /> {loc.route}
                      </span>
                    ) : null}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit ${loc.name}`}
                  onClick={() => setEditing(loc.id)}
                  className="size-9"
                >
                  <Pencil />
                </Button>
              </li>
            ),
          )}
        </ul>
      </CardBody>
    </Card>
  );
}
