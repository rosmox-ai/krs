import { ChevronRight, ClipboardList, MapPin, Plus, Tags, Wallet } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { requireClient } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { formatDate, formatDay, formatMoney } from "@/lib/format";
import { getBalance } from "@/modules/accounts/service";
import { businessRepository } from "@/modules/business/repository";
import { customerRepository, locationRepository } from "@/modules/customers/repository";
import { OrderStatusBadge } from "@/modules/orders/components/order-status-badge";
import { listOrderSummariesForCustomer } from "@/modules/orders/queries";
import { daysLeft, priceListStatus } from "@/modules/pricing/rules";
import { getPriceListFor } from "@/modules/pricing/service";

export const metadata = { title: "Home" };

export default async function PortalHome() {
  const user = await requireClient();
  const today = todayIso();

  const [business, customer, locations, orders, priceList, balance] = await Promise.all([
    businessRepository.get(),
    customerRepository.findById(user.customerId),
    locationRepository.listByCustomer(user.customerId),
    listOrderSummariesForCustomer(user.customerId, 5),
    getPriceListFor(user.customerId, today),
    getBalance(user.customerId),
  ]);

  const status = priceList
    ? priceListStatus(priceList, today, business.priceExpiryWarningDays)
    : null;
  const left = priceList ? daysLeft(priceList, today) : null;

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

      <div className="mt-6 grid gap-5 md:grid-cols-5">
        <Card className="md:col-span-3">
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

        <Card className="md:col-span-2">
          <CardHeader title="Your prices" />
          <CardBody className="space-y-3 pt-3">
            {priceList ? (
              <>
                <div className="flex items-center gap-2">
                  <Tags className="size-4 text-brand" />
                  <span className="text-sm font-medium">{priceList.name}</span>
                </div>
                <p className="text-sm text-muted">
                  Valid {formatDate(priceList.validFrom)}
                  {priceList.validTo ? ` to ${formatDate(priceList.validTo)}` : " onwards"}
                </p>
                {status === "expiring" ? (
                  <Badge tone="warning">
                    {left === 0 ? "Ends today" : `Ends in ${left} day${left === 1 ? "" : "s"}`}
                  </Badge>
                ) : (
                  <Badge tone="success">Active</Badge>
                )}
              </>
            ) : (
              <p className="text-sm text-muted">
                Standard rates apply. Your agreed rates will show here once they are set.
              </p>
            )}
            <ButtonLink href="/portal/prices" variant="secondary" className="w-full">
              See all prices
            </ButtonLink>
          </CardBody>
        </Card>
      </div>

      {balance > 0 ? (
        <Link
          href="/portal/account"
          className="mt-5 flex items-center gap-3 rounded-lg border border-border bg-surface p-4 shadow-xs hover:border-brand/40"
        >
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Wallet className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm text-muted">Amount due</div>
            <div className="tabular text-lg font-semibold">{formatMoney(balance)}</div>
          </div>
          <span className="text-sm font-medium text-brand">See bills</span>
          <ChevronRight className="size-4 text-muted" />
        </Link>
      ) : null}
    </>
  );
}
