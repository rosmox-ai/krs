import { notFound } from "next/navigation";

import { BackLink } from "@/components/ui/page";
import { requireClient } from "@/lib/auth/session";
import { PrintButton } from "@/modules/invoices/components/invoice-actions";
import { InvoiceDocument } from "@/modules/invoices/components/invoice-document";
import { getInvoiceDocument } from "@/modules/invoices/queries";

export const metadata = { title: "Invoice" };

export default async function PortalInvoicePage({ params }: PageProps<"/portal/invoices/[id]">) {
  const user = await requireClient();
  const { id } = await params;
  const doc = await getInvoiceDocument(id);
  if (!doc || doc.invoice.customerId !== user.customerId) notFound();

  return (
    <>
      <div className="no-print mb-4 flex items-center justify-between gap-2">
        <BackLink href="/portal/account">Account</BackLink>
        <PrintButton label="Download / print" />
      </div>
      <InvoiceDocument doc={doc} />
    </>
  );
}
