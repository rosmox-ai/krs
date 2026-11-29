import { CalendarClock, Info } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";
import { requireClient } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { businessRepository } from "@/modules/business/repository";
import { getCatalog } from "@/modules/catalog/queries";
import { customerRepository } from "@/modules/customers/repository";
import { PrintButton } from "@/modules/invoices/components/invoice-actions";
import { CustomerPriceTable } from "@/modules/pricing/components/customer-price-table";
import { PrintablePriceList } from "@/modules/pricing/components/printable-price-list";
import { priceListRepository } from "@/modules/pricing/repository";
import {
  customerPricing,
  daysLeft,
  resolveRate,
} from "@/modules/pricing/rules";

export const metadata = { title: "Prices" };

export default async function PortalPricesPage() {
  const user = await requireClient();
  const today = todayIso();
  const [business, lists, { items }] = await Promise.all([
    businessRepository.get(),
    priceListRepository.listByCustomer(user.customerId),
    getCatalog(),
  ]);
  const pricing = customerPricing(
    lists,
    user.customerId,
    today,
    business.priceExpiryWarningDays,
  );
  const current =
    pricing.status === "active" || pricing.status === "expiring"
      ? pricing.list
      : null;
  const next = pricing.next;
  const left = current ? daysLeft(current, today) : null;

  const rows = items
    .filter((i) => i.active)
    .map((i) => ({
      id: i.id,
      name: i.name,
      unit: i.unitSymbol,
      rate: resolveRate(i, current).rate,
      nextRate: next ? resolveRate(i, next).rate : null,
    }));

  const customer = await customerRepository.findById(user.customerId);

  return (
    <>
      <PrintablePriceList
        business={business}
        customerName={customer?.name ?? ""}
        validFrom={current?.validFrom ?? null}
        validTo={current?.validTo ?? null}
        rows={rows.map((r) => ({ name: r.name, unit: r.unit, rate: r.rate }))}
      />
      <div className="print:hidden">
        <PageHeader
          title="Your prices"
          description="Rates for your orders today."
          actions={<PrintButton label="Print" />}
        />

        <Card className="mb-4">
          <CardBody className="space-y-2 py-4 text-sm">
            {current ? (
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  Agreed rates valid{" "}
                  <strong>{formatDate(current.validFrom)}</strong>
                  {current.validTo ? (
                    <>
                      {" "}
                      to <strong>{formatDate(current.validTo)}</strong>
                    </>
                  ) : (
                    " onwards"
                  )}
                </span>
                {pricing.status === "expiring" ? (
                  <Badge tone="warning">
                    {left === 0
                      ? "Ends today"
                      : `Ends in ${left} day${left === 1 ? "" : "s"}`}
                  </Badge>
                ) : (
                  <Badge tone="success">Active</Badge>
                )}
              </div>
            ) : (
              <p className="flex items-start gap-2 text-muted">
                <Info className="mt-0.5 size-4 shrink-0" />
                Standard rates apply. Contact us to agree rates for your
                account.
              </p>
            )}
            {next ? (
              <p className="flex items-start gap-2 text-info">
                <CalendarClock className="mt-0.5 size-4 shrink-0" />
                New rates start on {formatDate(next.validFrom)}.
              </p>
            ) : null}
          </CardBody>
        </Card>

        <CustomerPriceTable rows={rows} showNext={Boolean(next)} />
      </div>
    </>
  );
}
