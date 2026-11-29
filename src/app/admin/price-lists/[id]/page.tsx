import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  DeletePriceListButton,
  PriceListDetailsForm,
} from "@/modules/pricing/components/price-list-details-form";
import { PriceListStatusBadge } from "@/modules/pricing/components/price-list-status-badge";
import { RateGrid } from "@/modules/pricing/components/rate-grid";
import { getPriceListDetail } from "@/modules/pricing/queries";
import { businessRepository } from "@/modules/business/repository";
import { PrintButton } from "@/modules/invoices/components/invoice-actions";
import { PrintablePriceList } from "@/modules/pricing/components/printable-price-list";

export const metadata = { title: "Price list" };

export default async function PriceListPage({
  params,
  searchParams,
}: PageProps<"/admin/price-lists/[id]">) {
  await requireManager();
  const [{ id }, { renewed }] = await Promise.all([params, searchParams]);
  const [detail, business] = await Promise.all([
    getPriceListDetail(id, todayIso()),
    businessRepository.get(),
  ]);
  if (!detail) notFound();
  const { list, customer, status, daysLeft, newer, items, categories } = detail;
  const savedRates = Object.fromEntries(
    list.entries.map((e) => [e.itemId, String(e.rate)]),
  );
  const needsRenewal =
    (status === "expiring" || status === "expired") && !newer;
  const printRows = items
    .filter((i) => list.entries.some((e) => e.itemId === i.id))
    .map((i) => ({
      name: i.name,
      unit: i.unitSymbol,
      rate: list.entries.find((e) => e.itemId === i.id)!.rate,
    }));

  return (
    <>
      <PrintablePriceList
        business={business}
        customerName={customer?.name ?? list.name}
        validFrom={list.validFrom}
        validTo={list.validTo}
        rows={printRows}
      />
      <div className="print:hidden">
        <BackLink
          href={
            customer ? `/admin/customers/${customer.id}` : "/admin/price-lists"
          }
        >
          {customer?.name ?? "Price lists"}
        </BackLink>
        <PageHeader
          title={list.name}
          description={
            <span className="flex flex-wrap items-center gap-2">
              {customer ? (
                <Link
                  href={`/admin/customers/${customer.id}`}
                  className="font-medium text-foreground hover:text-brand"
                >
                  {customer.name}
                </Link>
              ) : null}
              <span>
                {formatDate(list.validFrom)} –{" "}
                {list.validTo ? formatDate(list.validTo) : "no end"}
              </span>
              <PriceListStatusBadge status={status} daysLeft={daysLeft} />
            </span>
          }
          actions={
            <>
              <PrintButton label="Print rates" />
              <ButtonLink
                href={`/admin/price-lists/${list.id}/renew`}
                variant={needsRenewal ? "primary" : "secondary"}
              >
                <RefreshCw /> Renew
              </ButtonLink>
            </>
          }
        />

        {renewed ? (
          <Card className="mb-4 border-success/30 bg-success-soft">
            <CardBody className="flex items-start gap-3 py-3 text-sm text-success sm:py-3">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              New list created with the copied rates. Check them below and press
              Save if you change any.
            </CardBody>
          </Card>
        ) : null}

        {needsRenewal || newer ? (
          <Card
            className={cn(
              "mb-4",
              newer
                ? "border-info/30 bg-info-soft"
                : status === "expired"
                  ? "border-danger/30 bg-danger-soft"
                  : "border-warning/30 bg-warning-soft",
            )}
          >
            <CardBody className="flex flex-wrap items-center gap-3 py-3 text-sm sm:py-3">
              {newer ? (
                <>
                  <CalendarClock className="size-4 shrink-0 text-info" />
                  <span className="min-w-0 flex-1">
                    Followed by <strong>{newer.name}</strong> from{" "}
                    {formatDate(newer.validFrom)}.
                  </span>
                  <ButtonLink
                    href={`/admin/price-lists/${newer.id}`}
                    variant="ghost"
                    size="sm"
                  >
                    Open <ArrowRight />
                  </ButtonLink>
                </>
              ) : (
                <>
                  <AlertTriangle
                    className={cn(
                      "size-4 shrink-0",
                      status === "expired" ? "text-danger" : "text-warning",
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    {status === "expired"
                      ? `Expired on ${formatDate(list.validTo!)}. ${customer?.name ?? "The customer"} is charged default rates until you renew.`
                      : `Ends ${daysLeft === 0 ? "today" : `in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`}. Renew to keep agreed rates without a gap.`}
                  </span>
                </>
              )}
            </CardBody>
          </Card>
        ) : null}

        <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
          <PriceListDetailsForm
            key={`${list.validFrom}-${list.validTo}-${list.name}`}
            list={list}
          />
          <DeletePriceListButton list={list} />
        </div>

        <RateGrid
          priceListId={list.id}
          items={items}
          categories={categories}
          savedRates={savedRates}
        />
      </div>
    </>
  );
}
