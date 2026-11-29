import { ChevronRight, ClipboardList, Plus } from "lucide-react";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { requireClient } from "@/lib/auth/session";
import { formatDay } from "@/lib/format";
import { locationRepository } from "@/modules/customers/repository";
import { OrderStatusBadge } from "@/modules/orders/components/order-status-badge";
import { listOrderSummariesForCustomer } from "@/modules/orders/queries";
import { isOpen } from "@/modules/orders/rules";

export const metadata = { title: "My orders" };

export default async function MyOrdersPage({ searchParams }: PageProps<"/portal/orders">) {
  const user = await requireClient();
  const [{ location }, orders, locations] = await Promise.all([
    searchParams,
    listOrderSummariesForCustomer(user.customerId),
    locationRepository.listByCustomer(user.customerId),
  ]);
  const filter = typeof location === "string" && locations.some((l) => l.id === location) ? location : "all";
  const visible = orders.filter((o) => filter === "all" || o.locationId === filter);
  // Soonest delivery first for orders still on their way.
  const open = visible.filter((o) => isOpen(o.status)).reverse();
  const past = visible.filter((o) => !isOpen(o.status));

  const section = (title: string, list: typeof visible) =>
    list.length ? (
      <section className="mb-6">
        <h2 className="mb-2 text-sm font-medium text-muted">{title}</h2>
        <ul className="space-y-2">
          {list.map((o) => (
            <li key={o.id}>
              <Link
                href={`/portal/orders/${o.id}`}
                className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-surface p-4 shadow-xs hover:border-brand/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{formatDay(o.deliveryDate)}</div>
                  <div className="truncate text-sm text-muted">
                    {o.locationName} · {o.itemCount} items · {o.number}
                  </div>
                </div>
                <OrderStatusBadge status={o.status} />
                <ChevronRight className="size-4 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <>
      <PageHeader
        title="My orders"
        actions={
          <ButtonLink href="/portal/new">
            <Plus /> New order
          </ButtonLink>
        }
      />
      {locations.length > 1 ? (
        <FilterTabs
          value={filter}
          hrefFor={(v) => (v === "all" ? "/portal/orders" : `/portal/orders?location=${v}`)}
          options={[
            { value: "all", label: "All locations" },
            ...locations.map((l) => ({ value: l.id, label: l.name })),
          ]}
        />
      ) : null}
      {visible.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders yet"
          action={
            <ButtonLink href="/portal/new">
              <Plus /> Place an order
            </ButtonLink>
          }
        />
      ) : (
        <>
          {section("In progress", open)}
          {section("Past orders", past)}
        </>
      )}
    </>
  );
}
