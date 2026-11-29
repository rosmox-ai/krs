import { Plus } from "lucide-react";
import { notFound } from "next/navigation";

import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { BackLink } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { formatDate, formatMoney } from "@/lib/format";
import { StatementTable } from "@/modules/accounts/components/statement-table";
import { getStatement } from "@/modules/accounts/service";
import { businessRepository } from "@/modules/business/repository";
import { PrintButton } from "@/modules/invoices/components/invoice-actions";

export const metadata = { title: "Statement" };

export default async function StatementPage({ params }: PageProps<"/admin/customers/[id]/statement">) {
  await requireManager();
  const { id } = await params;
  const [statement, business] = await Promise.all([getStatement(id), businessRepository.get()]);
  if (!statement) notFound();
  const { customer, rows, balance } = statement;

  return (
    <>
      <div className="no-print">
        <BackLink href={`/admin/customers/${id}`}>{customer.name}</BackLink>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <h1 className="mr-auto text-xl font-semibold sm:text-2xl">Account statement</h1>
          <PrintButton />
          <ButtonLink href={`/admin/payments?customer=${id}`}>
            <Plus /> Record payment
          </ButtonLink>
        </div>
      </div>

      <div className="mb-3 hidden print:block">
        <div className="font-bold uppercase">{business.legalName || business.name}</div>
        <div className="text-sm">Account statement as on {formatDate(todayIso())}</div>
      </div>

      <Card className="mb-4">
        <CardBody className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-lg font-semibold">{customer.name}</div>
            <div className="text-sm text-muted">{customer.address}</div>
          </div>
          <div className="text-right">
            <div className="text-sm text-muted">{balance > 0 ? "Amount due" : balance < 0 ? "Paid in advance" : "Balance"}</div>
            <div className="tabular text-2xl font-semibold">{formatMoney(Math.abs(balance))}</div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <StatementTable rows={rows} invoiceHref={(inv) => `/admin/invoices/${inv}`} />
        </CardBody>
      </Card>
    </>
  );
}
