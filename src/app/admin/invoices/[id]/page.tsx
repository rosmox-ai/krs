import { CheckCircle2, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { BackLink } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { formatDate, formatMoney } from "@/lib/format";
import { CancelInvoiceButton, PrintButton, WhatsAppButton } from "@/modules/invoices/components/invoice-actions";
import { InvoiceDocument } from "@/modules/invoices/components/invoice-document";
import { getInvoiceDocument } from "@/modules/invoices/queries";

export const metadata = { title: "Invoice" };

export default async function InvoicePage({ params, searchParams }: PageProps<"/admin/invoices/[id]">) {
  await requireManager();
  const [{ id }, { created, saved }] = await Promise.all([params, searchParams]);
  const doc = await getInvoiceDocument(id);
  if (!doc) notFound();
  const { invoice, customer, location } = doc;
  const issued = invoice.status === "issued";
  const phone = location?.phone || customer?.phone || "";
  const message = `${doc.business.name}\nInvoice ${invoice.number} dated ${formatDate(invoice.date)}\n${customer?.name} – ${location?.name}\nTotal: ${formatMoney(invoice.total)}\nThank you!`;

  return (
    <>
      <div className="no-print">
        <BackLink href="/admin/invoices">Invoices</BackLink>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <h1 className="mr-auto flex items-center gap-2 text-xl font-semibold sm:text-2xl">
            {invoice.number}
            {issued ? null : <Badge tone="danger">Cancelled</Badge>}
            {invoice.paymentId ? <Badge tone="success">Paid</Badge> : null}
          </h1>
          <PrintButton />
          {issued ? <WhatsAppButton phone={phone} text={message} /> : null}
          {issued ? (
            <ButtonLink href={`/admin/invoices/${id}/edit`} variant="secondary">
              <Pencil /> Edit
            </ButtonLink>
          ) : null}
        </div>
        {created || saved ? (
          <Card className="mb-4 border-success/30 bg-success-soft">
            <CardBody className="flex items-start gap-3 py-3 text-sm text-success sm:py-3">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              {created ? "Invoice created. Print it or send it on WhatsApp." : "Invoice saved."}
            </CardBody>
          </Card>
        ) : null}
        {customer ? (
          <p className="mb-4 text-sm text-muted">
            <Link href={`/admin/customers/${customer.id}/statement`} className="font-medium text-brand hover:underline">
              {customer.name}&apos;s account
            </Link>{" "}
            · {doc.orders.length ? `Billed orders: ${doc.orders.map((o) => o.number).join(", ")}` : "No linked order"}
          </p>
        ) : null}
      </div>

      <InvoiceDocument doc={doc} />

      {issued ? (
        <div className="no-print mt-4 flex justify-end">
          <CancelInvoiceButton invoiceId={id} />
        </div>
      ) : null}
    </>
  );
}
