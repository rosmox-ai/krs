import {
  AlertTriangle,
  ChevronRight,
  ClipboardList,
  Inbox,
  MapPin,
  MessageSquareText,
  PackageCheck,
  Plus,
  ReceiptText,
  Sheet,
  Truck,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { StatCard } from "@/components/ui/stat";
import { requireManager } from "@/lib/auth/session";
import { addDays, todayIso } from "@/lib/dates";
import { formatDate, formatDay, formatMoneyShort } from "@/lib/format";
import { listBalances } from "@/modules/accounts/service";
import { listBillableGroups } from "@/modules/invoices/queries";
import { OrderStatusBadge } from "@/modules/orders/components/order-status-badge";
import { listOrderSummariesForDate } from "@/modules/orders/queries";
import { openOrderStatuses } from "@/modules/orders/status";
import { daysLeft } from "@/modules/pricing/rules";
import { getPriceListAlerts } from "@/modules/pricing/service";

export const metadata = { title: "Today" };

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function TodayPage() {
  const user = await requireManager();
  const today = todayIso();
  const tomorrow = addDays(today, 1);

  const [todayOrders, tomorrowOrders, priceAlerts, billable, balances] = await Promise.all([
    listOrderSummariesForDate(today),
    listOrderSummariesForDate(tomorrow),
    getPriceListAlerts(today),
    listBillableGroups(),
    listBalances(),
  ]);
  const toBill = billable.filter((g) => g.allDelivered || g.deliveryDate <= today);
  const owing = balances.filter((b) => b.balance > 0);
  const owed = owing.reduce((s, b) => s + b.balance, 0);

  const active = todayOrders.filter((o) => o.status !== "cancelled");
  const newOrders = active.filter((o) => o.status === "placed");
  const toPack = active.filter((o) => o.status === "confirmed");
  const ready = active.filter((o) => o.status === "packed" || o.status === "dispatched");
  const locations = new Set(active.map((o) => o.locationId));
  const tomorrowOpen = tomorrowOrders.filter((o) => openOrderStatuses.includes(o.status));

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user.name.split(" ")[0]}`}
        description={`${formatDay(today)} · deliveries for today`}
        actions={
          <>
            <ButtonLink href="/admin/orders/paste" variant="secondary">
              <MessageSquareText /> Paste from WhatsApp
            </ButtonLink>
            <ButtonLink href="/admin/orders/new">
              <Plus /> New order
            </ButtonLink>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Orders today"
          value={active.length}
          hint={`${locations.size} delivery locations`}
          icon={ClipboardList}
          href="/admin/orders"
        />
        <StatCard
          label="New – to confirm"
          value={newOrders.length}
          hint={newOrders.length ? "Waiting for you" : "All confirmed"}
          icon={Inbox}
          tone="info"
          href="/admin/orders?status=placed"
        />
        <StatCard
          label="To pack"
          value={toPack.length}
          hint="Confirmed orders"
          icon={PackageCheck}
          tone="warning"
          href="/admin/order-sheet"
        />
        <StatCard
          label="Packed / on the way"
          value={ready.length}
          hint={`Tomorrow: ${tomorrowOpen.length} order${tomorrowOpen.length === 1 ? "" : "s"}`}
          icon={Truck}
          tone="accent"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Today's orders"
            description={formatDate(today)}
            action={
              <ButtonLink href="/admin/order-sheet" variant="ghost" size="sm">
                <Sheet /> Order sheet
              </ButtonLink>
            }
          />
          <CardBody className="pt-3">
            {active.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No orders for today yet"
                description="Orders placed by customers, or added by you, show up here."
              />
            ) : (
              <ul className="divide-y divide-border">
                {active.map((o) => (
                  <li key={o.id}>
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-surface-muted"
                    >
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-muted text-muted">
                        <MapPin className="size-[18px]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{o.customerName}</div>
                        <div className="truncate text-sm text-muted">
                          {o.locationName} · {o.number} · {o.itemCount} items
                          {o.source === "whatsapp" ? " · from WhatsApp" : ""}
                        </div>
                      </div>
                      <OrderStatusBadge status={o.status} />
                      <ChevronRight className="hidden size-4 text-muted sm:block" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <div className="grid content-start gap-5 md:grid-cols-2 xl:grid-cols-1">
          <Card>
            <CardHeader
              title="Price lists"
              description="Rates that expire soon or have expired"
            />
            <CardBody className="pt-3">
              {priceAlerts.length === 0 ? (
                <p className="text-sm text-muted">All customer rates are up to date.</p>
              ) : (
                <ul className="space-y-2">
                  {priceAlerts.map(({ list, customerName, status }) => {
                    const left = daysLeft(list, today);
                    return (
                      <li key={list.id}>
                        <Link
                          href={`/admin/price-lists/${list.id}`}
                          className="flex items-start gap-3 rounded-lg border border-border p-3 hover:border-brand/40"
                        >
                          <AlertTriangle
                            className={
                              status === "expired"
                                ? "mt-0.5 size-4 shrink-0 text-danger"
                                : "mt-0.5 size-4 shrink-0 text-warning"
                            }
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium">{customerName}</div>
                            <div className="text-xs text-muted">
                              {status === "expired"
                                ? `Expired on ${formatDate(list.validTo!)}`
                                : left === 0
                                  ? "Expires today"
                                  : `Expires in ${left} day${left === 1 ? "" : "s"}`}
                            </div>
                          </div>
                          <Badge tone={status === "expired" ? "danger" : "warning"}>Renew</Badge>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Billing" />
            <CardBody className="space-y-2 pt-3">
              <Link
                href="/admin/invoices"
                className="flex items-center gap-3 rounded-lg border border-border p-3 hover:border-brand/40"
              >
                <ReceiptText className="size-4 shrink-0 text-accent" />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="font-medium">{toBill.length} deliver{toBill.length === 1 ? "y" : "ies"}</span>{" "}
                  <span className="text-muted">waiting to be billed</span>
                </span>
                <ChevronRight className="size-4 text-muted" />
              </Link>
              <Link
                href="/admin/payments"
                className="flex items-center gap-3 rounded-lg border border-border p-3 hover:border-brand/40"
              >
                <Wallet className="size-4 shrink-0 text-warning" />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="tabular font-medium">{formatMoneyShort(owed)}</span>{" "}
                  <span className="text-muted">
                    owed by {owing.length} customer{owing.length === 1 ? "" : "s"}
                  </span>
                </span>
                <ChevronRight className="size-4 text-muted" />
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Quick actions" />
            <CardBody className="grid gap-2 pt-3">
              <ButtonLink href="/admin/order-sheet" variant="secondary" className="w-full justify-start whitespace-normal">
                <Sheet /> Print today&apos;s order sheet
              </ButtonLink>
              <ButtonLink href="/admin/invoices/new" variant="secondary" className="w-full justify-start whitespace-normal">
                <ReceiptText /> Create invoice
              </ButtonLink>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
