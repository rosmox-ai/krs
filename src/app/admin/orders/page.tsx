import { ChevronRight, ClipboardList, MessageSquareText, Plus } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { DateNav } from "@/components/ui/date-nav";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { OrderStatusBadge } from "@/modules/orders/components/order-status-badge";
import { ConfirmAllButton, QuickConfirmButton } from "@/modules/orders/components/status-actions";
import { listOrderSummaries } from "@/modules/orders/queries";
import { orderStatuses, type OrderStatus } from "@/modules/orders/schema";
import { orderStatusLabel } from "@/modules/orders/status";

export const metadata = { title: "Orders" };

const sourceLabel = { client: null, owner: "Added by you", whatsapp: "WhatsApp" } as const;

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireManager();
  const params = await searchParams;
  const today = todayIso();
  const date = typeof params.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today;
  const status =
    typeof params.status === "string" && orderStatuses.includes(params.status as OrderStatus)
      ? (params.status as OrderStatus)
      : null;

  const all = await listOrderSummaries({ date });
  const visible = status ? all.filter((o) => o.status === status) : all.filter((o) => o.status !== "cancelled");
  const newCount = all.filter((o) => o.status === "placed").length;

  const href = (next: { date?: string; status?: string | null }) => {
    const q = new URLSearchParams();
    const d = next.date ?? date;
    if (d !== today) q.set("date", d);
    const s = next.status === undefined ? status : next.status;
    if (s) q.set("status", s);
    const qs = q.toString();
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  };

  return (
    <>
      <PageHeader
        title="Orders"
        description="Orders by delivery day"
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

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <DateNav date={date} today={today} hrefFor={(d) => href({ date: d })} />
        {newCount > 1 ? (
          <div className="ml-auto">
            <ConfirmAllButton date={date} count={newCount} />
          </div>
        ) : null}
      </div>

      <FilterTabs
        value={status ?? "all"}
        hrefFor={(v) => href({ status: v === "all" ? null : v })}
        options={[
          { value: "all", label: "All", count: all.filter((o) => o.status !== "cancelled").length },
          ...orderStatuses.map((s) => ({
            value: s,
            label: orderStatusLabel[s],
            count: all.filter((o) => o.status === s).length,
          })),
        ].filter((o) => o.value === "all" || o.count > 0 || o.value === status)}
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={status ? `No ${orderStatusLabel[status].toLowerCase()} orders` : "No orders for this day"}
          description="Orders placed by customers, or added by you, show up here."
        />
      ) : (
        <ul className="space-y-2">
          {visible.map((o) => (
            <li
              key={o.id}
              className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-surface p-3 shadow-xs sm:p-4"
            >
              <Link href={`/admin/orders/${o.id}`} className="min-w-0 flex-1 hover:text-brand">
                <div className="flex items-center gap-2">
                  <span className="truncate font-semibold">{o.customerName}</span>
                  {sourceLabel[o.source] ? (
                    <Badge tone={o.source === "whatsapp" ? "success" : "muted"} className="hidden sm:inline-flex">
                      {sourceLabel[o.source]}
                    </Badge>
                  ) : null}
                </div>
                <div className="truncate text-sm text-muted">
                  {o.locationName} · {o.itemCount} items · {o.number}
                  {o.notes ? ` · “${o.notes}”` : ""}
                </div>
              </Link>
              {o.status === "placed" ? <QuickConfirmButton orderId={o.id} /> : null}
              <OrderStatusBadge status={o.status} />
              <Link href={`/admin/orders/${o.id}`} aria-label={`Open ${o.number}`} className="hidden text-muted sm:block">
                <ChevronRight className="size-4" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
