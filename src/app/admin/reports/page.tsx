import { Download, IndianRupee, ReceiptText, Wallet } from "lucide-react";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page";
import { StatCard } from "@/components/ui/stat";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { formatDate, formatMoney, formatQty } from "@/lib/format";
import { cn } from "@/lib/utils";
import { listBalances } from "@/modules/accounts/service";
import { businessRepository } from "@/modules/business/repository";
import { paymentModeLabel } from "@/modules/payments/schema";
import { SalesByDayChart } from "@/modules/reports/components/sales-by-day-chart";
import { rangePresets } from "@/modules/reports/ranges";
import { getSalesReport } from "@/modules/reports/service";

export const metadata = { title: "Reports" };

const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  await requireManager();
  const params = await searchParams;
  const today = todayIso();
  const business = await businessRepository.get();
  const presets = rangePresets(today, business.fyStartMonth);
  const preset = presets.find((p) => p.id === params.range) ?? (isDate(params.from) ? null : presets[2]);
  let from = preset?.from ?? (isDate(params.from) ? params.from : presets[2].from);
  let to = preset?.to ?? (isDate(params.to) ? params.to : today);
  if (from > to) [from, to] = [to, from];

  const [report, balances] = await Promise.all([getSalesReport(from, to), listBalances()]);
  const owed = balances.filter((b) => b.balance > 0).reduce((s, b) => s + b.balance, 0);
  const topCustomer = report.byCustomer[0]?.total ?? 1;
  const csv = (type: string) => `/admin/reports/export?type=${type}&from=${from}&to=${to}`;

  return (
    <>
      <PageHeader title="Reports" description={`${formatDate(from)} to ${formatDate(to)}`} />

      <div className="mb-5 flex flex-wrap items-end gap-2">
        <div className="no-scrollbar -mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:w-auto sm:px-0">
          {presets.map((p) => (
            <Link
              key={p.id}
              href={`/admin/reports?range=${p.id}`}
              className={cn(
                "inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium",
                preset?.id === p.id ? "border-brand bg-brand text-brand-foreground" : "border-border bg-surface hover:bg-surface-muted",
              )}
            >
              {p.label}
            </Link>
          ))}
        </div>
        <form className="flex flex-wrap items-center gap-2" action="/admin/reports">
          <Input type="date" name="from" defaultValue={from} aria-label="From" className="h-9 w-auto" />
          <span className="text-sm text-muted">to</span>
          <Input type="date" name="to" defaultValue={to} max={today} aria-label="To" className="h-9 w-auto" />
          <button type="submit" className="h-9 rounded-lg border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-muted">
            Show
          </button>
        </form>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Sales" value={formatMoney(report.sales)} hint={`${report.invoiceCount} invoice${report.invoiceCount === 1 ? "" : "s"}`} icon={IndianRupee} />
        <StatCard
          label="Average bill"
          value={formatMoney(report.invoiceCount ? report.sales / report.invoiceCount : 0)}
          hint={report.discount ? `Discounts ${formatMoney(report.discount)}` : "No discounts"}
          icon={ReceiptText}
          tone="info"
        />
        <StatCard label="Money received" value={formatMoney(report.received)} hint="Payments in this period" icon={Wallet} tone="accent" />
        <StatCard label="Owed today" value={formatMoney(owed)} hint="All customers" icon={Wallet} tone="warning" href="/admin/payments" />
      </div>

      <Card className="mb-5">
        <CardHeader title="Sales" description={report.byDay.length > 45 ? "Invoice totals per month" : "Invoice totals per day"} />
        <CardBody className="pt-3">
          {report.invoiceCount ? (
            <SalesByDayChart days={report.byDay} />
          ) : (
            <p className="py-8 text-center text-sm text-muted">No invoices in this period.</p>
          )}
        </CardBody>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="By customer"
            action={
              <ButtonLink href={csv("customers")} variant="ghost" size="sm" prefetch={false}>
                <Download /> CSV
              </ButtonLink>
            }
          />
          <CardBody className="pt-3">
            {report.byCustomer.length === 0 ? (
              <p className="text-sm text-muted">No sales.</p>
            ) : (
              <ul className="space-y-3">
                {report.byCustomer.map((c) => (
                  <li key={c.customerId}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <Link href={`/admin/customers/${c.customerId}/statement`} className="min-w-0 truncate font-medium hover:text-brand">
                        {c.name}
                      </Link>
                      <span className="tabular shrink-0 font-semibold">{formatMoney(c.total)}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-surface-muted">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${(c.total / topCustomer) * 100}%` }} />
                    </div>
                    <div className="mt-0.5 text-xs text-muted">
                      {c.invoices} invoice{c.invoices === 1 ? "" : "s"} · {c.locations.join(", ")}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="By item"
            description="Quantity sold and amount"
            action={
              <ButtonLink href={csv("items")} variant="ghost" size="sm" prefetch={false}>
                <Download /> CSV
              </ButtonLink>
            }
          />
          <CardBody className="pt-3">
            {report.byItem.length === 0 ? (
              <p className="text-sm text-muted">No sales.</p>
            ) : (
              <table className="tabular w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs tracking-wide text-muted uppercase">
                    <th className="py-1.5 font-medium">Item</th>
                    <th className="py-1.5 text-right font-medium">Qty</th>
                    <th className="py-1.5 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byItem.slice(0, 15).map((i) => (
                    <tr key={i.itemId} className="border-b border-border/60">
                      <td className="py-1.5">{i.name}</td>
                      <td className="py-1.5 text-right">
                        {formatQty(i.qty)} <span className="text-xs text-muted">{i.unit}</span>
                      </td>
                      <td className="py-1.5 text-right font-medium">{formatMoney(i.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {report.byItem.length > 15 ? (
              <p className="mt-2 text-xs text-muted">Top 15 of {report.byItem.length} items. Download the CSV for all.</p>
            ) : null}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Invoices"
            action={
              <ButtonLink href={csv("invoices")} variant="ghost" size="sm" prefetch={false}>
                <Download /> CSV
              </ButtonLink>
            }
          />
          <CardBody className="pt-3">
            {report.invoices.length === 0 ? (
              <p className="text-sm text-muted">No invoices.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {[...report.invoices].reverse().slice(0, 10).map((i) => (
                  <li key={i.id}>
                    <Link href={`/admin/invoices/${i.id}`} className="-mx-2 flex justify-between gap-3 rounded-lg px-2 py-2 hover:bg-surface-muted">
                      <span className="min-w-0 truncate">
                        {i.customer} <span className="text-muted">· {i.number} · {formatDate(i.date)}</span>
                      </span>
                      <span className="tabular shrink-0 font-medium">{formatMoney(i.total)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Money received by mode" />
          <CardBody className="pt-3">
            {report.byMode.length === 0 ? (
              <p className="text-sm text-muted">No payments in this period.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {report.byMode.map((m) => (
                  <li key={m.mode} className="flex justify-between py-2">
                    <span>{paymentModeLabel[m.mode]}</span>
                    <span className="tabular font-medium">{formatMoney(m.amount)}</span>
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
