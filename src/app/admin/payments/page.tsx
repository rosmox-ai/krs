import { ChevronRight, Wallet } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { StatCard } from "@/components/ui/stat";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { formatDate, formatMoney } from "@/lib/format";
import { listBalances } from "@/modules/accounts/service";
import { customerRepository } from "@/modules/customers/repository";
import { DeletePaymentButton } from "@/modules/payments/components/delete-payment-button";
import { PaymentForm } from "@/modules/payments/components/payment-form";
import { paymentRepository } from "@/modules/payments/repository";
import { paymentModeLabel } from "@/modules/payments/schema";

export const metadata = { title: "Payments" };

export default async function PaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  await requireManager();
  const { customer } = await searchParams;
  const today = todayIso();
  const [balances, payments, customers] = await Promise.all([
    listBalances(),
    paymentRepository.findMany({ orderBy: [{ field: "date", direction: "desc" }, { field: "createdAt", direction: "desc" }], limit: 30 }),
    customerRepository.findMany(),
  ]);
  const name = new Map(customers.map((c) => [c.id, c.name]));
  const owing = balances.filter((b) => b.balance > 0);
  const totalOwed = owing.reduce((s, b) => s + b.balance, 0);
  const monthStart = `${today.slice(0, 8)}01`;
  const receivedThisMonth = payments.filter((p) => p.date >= monthStart).reduce((s, p) => s + p.amount, 0);

  return (
    <>
      <PageHeader title="Payments" description="Who owes what, and money received." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Money owed" value={formatMoney(totalOwed)} hint={`${owing.length} customer${owing.length === 1 ? "" : "s"}`} icon={Wallet} tone="warning" />
        <StatCard label="Received this month" value={formatMoney(receivedThisMonth)} hint="From the payments below" icon={Wallet} tone="info" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Money owed" description="Opening balance + invoices − payments" />
            <CardBody className="pt-3">
              {owing.length === 0 ? (
                <p className="text-sm text-muted">Nobody owes anything right now.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {owing.map((b) => (
                    <li key={b.customerId}>
                      <Link href={`/admin/customers/${b.customerId}/statement`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-surface-muted">
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium">{b.name}</div>
                          <div className="text-sm text-muted">
                            {b.billingType === "credit" ? "Credit" : "Cash"} · {b.lastPayment ? `last paid ${b.lastPayment}` : "no payments yet"}
                          </div>
                        </div>
                        <span className="tabular font-semibold">{formatMoney(b.balance)}</span>
                        <ChevronRight className="size-4 text-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Recent payments" />
            <CardBody className="pt-3">
              {payments.length === 0 ? (
                <EmptyState icon={Wallet} title="No payments yet" className="py-8" />
              ) : (
                <ul className="divide-y divide-border">
                  {payments.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{name.get(p.customerId)}</div>
                        <div className="truncate text-sm text-muted">
                          {formatDate(p.date)} · {paymentModeLabel[p.mode]}
                          {p.reference ? ` · ${p.reference}` : ""}
                          {p.invoiceId ? " · with invoice" : ""}
                        </div>
                      </div>
                      <span className="tabular font-semibold text-success">{formatMoney(p.amount)}</span>
                      {p.invoiceId ? <Badge>Invoice</Badge> : <DeletePaymentButton paymentId={p.id} />}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="min-w-0">
          <PaymentForm
            today={today}
            defaultCustomerId={typeof customer === "string" ? customer : undefined}
            customers={balances.filter((b) => b.active).map((b) => ({ id: b.customerId, name: b.name, balance: b.balance })).sort((a, b) => a.name.localeCompare(b.name))}
          />
        </div>
      </div>
    </>
  );
}
