import { ChevronRight, Plus, ReceiptText } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { formatDate, formatDay, formatMoney } from "@/lib/format";
import { listBillableGroups, listInvoiceSummaries, type InvoiceSummary } from "@/modules/invoices/queries";

export const metadata = { title: "Invoices" };

const filters = {
  all: { label: "All", test: (i: InvoiceSummary) => i.status === "issued" },
  credit: { label: "Credit", test: (i: InvoiceSummary) => i.status === "issued" && i.paymentType === "credit" },
  cash: { label: "Cash", test: (i: InvoiceSummary) => i.status === "issued" && i.paymentType === "cash" },
  cancelled: { label: "Cancelled", test: (i: InvoiceSummary) => i.status === "cancelled" },
} as const;
type FilterId = keyof typeof filters;

export default async function InvoicesPage({ searchParams }: PageProps<"/admin/invoices">) {
  await requireManager();
  const { show } = await searchParams;
  const filter: FilterId = typeof show === "string" && show in filters ? (show as FilterId) : "all";
  const today = todayIso();
  const [invoices, groups] = await Promise.all([listInvoiceSummaries(), listBillableGroups()]);
  // Ready to bill: delivered, or due today or earlier.
  const ready = groups.filter((g) => g.allDelivered || g.deliveryDate <= today);
  const visible = invoices.filter(filters[filter].test);

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Bills for delivered orders. Print them, or send them on WhatsApp."
        actions={
          <ButtonLink href="/admin/invoices/new">
            <Plus /> New invoice
          </ButtonLink>
        }
      />

      {ready.length ? (
        <Card className="mb-5 border-accent/30">
          <CardHeader title="Ready to bill" description={`${ready.length} delivery${ready.length === 1 ? "" : "s"} without an invoice`} />
          <CardBody className="pt-3">
            <ul className="grid gap-2 md:grid-cols-2">
              {ready.map((g) => (
                <li key={g.key} className="min-w-0">
                  <Link
                    href={`/admin/invoices/new?location=${g.locationId}&date=${g.deliveryDate}`}
                    className="flex min-w-0 items-center gap-3 rounded-lg border border-border p-3 hover:border-brand/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{g.customerName}</div>
                      <div className="truncate text-sm text-muted">
                        {g.locationName} · {formatDay(g.deliveryDate)} · {g.itemCount} items
                      </div>
                    </div>
                    <span className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-brand px-3 text-sm font-medium text-brand-foreground">
                      <ReceiptText className="size-4" /> Bill
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      ) : null}

      <FilterTabs
        value={filter}
        hrefFor={(v) => (v === "all" ? "/admin/invoices" : `/admin/invoices?show=${v}`)}
        options={(Object.keys(filters) as FilterId[]).map((id) => ({
          value: id,
          label: filters[id].label,
          count: invoices.filter(filters[id].test).length,
        }))}
      />

      {visible.length === 0 ? (
        <EmptyState icon={ReceiptText} title="No invoices yet" description="Bill an order from the list above, or start a new invoice." />
      ) : (
        <ul className="space-y-2">
          {visible.map((i) => (
            <li key={i.id}>
              <Link
                href={`/admin/invoices/${i.id}`}
                className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-surface p-3 shadow-xs hover:border-brand/40 sm:p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{i.customerName}</div>
                  <div className="truncate text-sm text-muted">
                    {i.number} · {formatDate(i.date)} · {i.locationName}
                  </div>
                </div>
                <div className="text-right">
                  <div className="tabular font-semibold">{formatMoney(i.total)}</div>
                  {i.status === "cancelled" ? (
                    <Badge tone="danger">Cancelled</Badge>
                  ) : i.paymentType === "cash" ? (
                    <Badge tone={i.paymentId ? "success" : "warning"}>{i.paymentId ? "Cash · paid" : "Cash · unpaid"}</Badge>
                  ) : (
                    <Badge tone="accent">Credit</Badge>
                  )}
                </div>
                <ChevronRight className="hidden size-4 shrink-0 text-muted sm:block" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
