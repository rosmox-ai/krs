import { ChevronRight, ClipboardList, MapPin, Plus } from "lucide-react";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { requireClient } from "@/lib/auth/session";
import { formatDay } from "@/lib/format";
import { customerRepository, locationRepository } from "@/modules/customers/repository";
import { OrderStatusBadge } from "@/modules/orders/components/order-status-badge";
import { listOrderSummariesForCustomer } from "@/modules/orders/queries";

export const metadata = { title: "Home" };

export default async function PortalHome() {
  const user = await requireClient();

  const [customer, locations, orders] = await Promise.all([
    customerRepository.findById(user.customerId),
    locationRepository.listByCustomer(user.customerId),
    listOrderSummariesForCustomer(user.customerId, 5),
  ]);

  return (
    <>
      <PageHeader
        title={`Hello, ${user.name.split(" ")[0]}`}
        description={customer?.name}
        actions={
          <ButtonLink href="/portal/new" size="lg" className="hidden md:inline-flex">
            <Plus /> New order
          </ButtonLink>
        }
      />

      <section aria-labelledby="locations-title">
        <h2 id="locations-title" className="mb-2 text-sm font-medium text-muted">
          Order for a location
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {locations.map((loc) => (
            <Link
              key={loc.id}
              href={`/portal/new?location=${loc.id}`}
              className="group flex min-w-0 items-center gap-3 rounded-lg border border-border bg-surface p-4 shadow-xs transition-colors hover:border-brand/50"
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                <MapPin className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{loc.name}</div>
                <div className="truncate text-sm text-muted">{loc.address}</div>
              </div>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground transition-transform group-hover:scale-105">
                <Plus className="size-5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-6">
        <Card>
          <CardHeader
            title="Recent orders"
            action={
              <ButtonLink href="/portal/orders" variant="ghost" size="sm">
                See all
              </ButtonLink>
            }
          />
          <CardBody className="pt-3">
            {orders.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No orders yet"
                description="Pick a location above to place your first order."
              />
            ) : (
              <ul className="divide-y divide-border">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link
                      href={`/portal/orders/${o.id}`}
                      className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-surface-muted"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{o.locationName}</div>
                        <div className="truncate text-sm text-muted">
                          {formatDay(o.deliveryDate)} · {o.itemCount} items
                        </div>
                      </div>
                      <OrderStatusBadge status={o.status} />
                      <ChevronRight className="size-4 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

      </div>

    </>
  );
}
