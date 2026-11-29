import { ChevronRight, Mail, MapPin, Pencil, Phone, Plus, ReceiptText, Tags, Wallet } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { formatDate, formatMoney } from "@/lib/format";
import { LocationsCard } from "@/modules/customers/components/locations-card";
import { LoginsCard } from "@/modules/customers/components/logins-card";
import { getBalance } from "@/modules/accounts/service";
import { getCustomerDetail } from "@/modules/customers/queries";
import { PriceListStatusBadge } from "@/modules/pricing/components/price-list-status-badge";

export const metadata = { title: "Customer" };

export default async function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  await requireManager();
  const { id } = await params;
  const [detail, balance] = await Promise.all([getCustomerDetail(id, todayIso()), getBalance(id)]);
  if (!detail) notFound();
  const { customer, locations, priceLists, logins } = detail;

  return (
    <>
      <BackLink href="/admin/customers">Customers</BackLink>
      <PageHeader
        title={customer.name}
        description={
          <span className="flex flex-wrap items-center gap-1.5">
            <Badge tone={customer.billingType === "credit" ? "accent" : "muted"}>
              {customer.billingType === "credit" ? "Credit" : "Cash"}
            </Badge>
            {!customer.active ? <Badge tone="danger">Hidden</Badge> : null}
          </span>
        }
        actions={
          <ButtonLink href={`/admin/customers/${id}/edit`} variant="secondary">
            <Pencil /> Edit details
          </ButtonLink>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <LocationsCard customerId={id} locations={locations} />
          <LoginsCard customerId={id} logins={logins} />
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Account"
              action={
                <ButtonLink href={`/admin/customers/${id}/statement`} variant="ghost" size="sm">
                  Statement
                </ButtonLink>
              }
            />
            <CardBody className="space-y-3 pt-3">
              <div>
                <div className="text-sm text-muted">{balance > 0 ? "Amount due" : balance < 0 ? "Paid in advance" : "Nothing due"}</div>
                <div className="tabular text-2xl font-semibold">{formatMoney(Math.abs(balance))}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <ButtonLink href={`/admin/payments?customer=${id}`} variant="soft" size="sm">
                  <Wallet /> Record payment
                </ButtonLink>
                <ButtonLink href={`/admin/invoices/new?customer=${id}`} variant="ghost" size="sm">
                  <ReceiptText /> New invoice
                </ButtonLink>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Contact" />
            <CardBody className="space-y-2.5 pt-3 text-sm">
              {customer.phone ? (
                <a href={`tel:${customer.phone}`} className="flex items-center gap-2 hover:text-brand">
                  <Phone className="size-4 text-muted" /> {customer.phone}
                </a>
              ) : null}
              {customer.email ? (
                <a href={`mailto:${customer.email}`} className="flex items-center gap-2 break-all hover:text-brand">
                  <Mail className="size-4 shrink-0 text-muted" /> {customer.email}
                </a>
              ) : null}
              {customer.address ? (
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-muted" /> {customer.address}
                </p>
              ) : null}
              <p className="flex items-center gap-2">
                <Wallet className="size-4 text-muted" />
                Opening balance <span className="tabular font-medium">{formatMoney(customer.openingBalance)}</span>
              </p>
              {customer.notes ? (
                <p className="rounded-lg bg-surface-muted p-2.5 text-muted">{customer.notes}</p>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Price lists"
              description="Agreed rates and how long they last"
              action={
                <ButtonLink href={`/admin/price-lists/new?customer=${id}`} variant="soft" size="sm">
                  <Plus /> New
                </ButtonLink>
              }
            />
            <CardBody className="pt-3">
              {priceLists.length === 0 ? (
                <p className="flex items-start gap-2 text-sm text-muted">
                  <Tags className="mt-0.5 size-4 shrink-0" />
                  No price list. Item default rates are used.
                </p>
              ) : (
                <ul className="space-y-2">
                  {priceLists.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/admin/price-lists/${p.id}`}
                        className="flex items-center gap-3 rounded-lg border border-border p-3 hover:border-brand/40"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{p.name}</div>
                          <div className="text-xs text-muted">
                            {formatDate(p.validFrom)} – {p.validTo ? formatDate(p.validTo) : "no end"} ·{" "}
                            {p.itemCount} items
                          </div>
                        </div>
                        <PriceListStatusBadge status={p.status} daysLeft={p.daysLeft} />
                        <ChevronRight className="size-4 shrink-0 text-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
