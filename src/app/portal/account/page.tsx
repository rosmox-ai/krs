import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";
import { requireClient } from "@/lib/auth/session";
import { formatMoney } from "@/lib/format";
import { StatementTable } from "@/modules/accounts/components/statement-table";
import { getStatement } from "@/modules/accounts/service";
import { businessRepository } from "@/modules/business/repository";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireClient();
  const [statement, business] = await Promise.all([getStatement(user.customerId), businessRepository.get()]);
  const balance = statement?.balance ?? 0;

  return (
    <>
      <PageHeader title="Account" description="Your bills and payments" />
      <Card className="mb-4">
        <CardBody>
          <div className="text-sm text-muted">{balance > 0 ? "Amount due" : balance < 0 ? "Paid in advance" : "Nothing due"}</div>
          <div className="tabular text-3xl font-semibold">{formatMoney(Math.abs(balance))}</div>
          {balance > 0 ? (
            <p className="mt-2 text-sm text-muted">
              To pay, contact {business.name} on {business.phones[0]}. Payments show here once they are recorded.
            </p>
          ) : null}
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Statement" />
        <CardBody className="pt-3">
          <StatementTable rows={statement?.rows ?? []} invoiceHref={(id) => `/portal/invoices/${id}`} />
        </CardBody>
      </Card>
    </>
  );
}
