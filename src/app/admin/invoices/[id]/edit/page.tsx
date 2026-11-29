import { notFound, redirect } from "next/navigation";

import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { updateInvoiceAction } from "@/modules/invoices/actions";
import { InvoiceEditor } from "@/modules/invoices/components/invoice-editor";
import { getInvoiceEditorData } from "@/modules/invoices/queries";
import { invoiceRepository } from "@/modules/invoices/repository";
import { orderRepository } from "@/modules/orders/repository";
import { paymentRepository } from "@/modules/payments/repository";

export const metadata = { title: "Edit invoice" };

export default async function EditInvoicePage({ params }: PageProps<"/admin/invoices/[id]/edit">) {
  await requireManager();
  const { id } = await params;
  const invoice = await invoiceRepository.findById(id);
  if (!invoice) notFound();
  if (invoice.status !== "issued") redirect(`/admin/invoices/${id}`);
  const [data, orders, payment] = await Promise.all([
    getInvoiceEditorData(invoice.customerId),
    Promise.all(invoice.orderIds.map((o) => orderRepository.findById(o))),
    invoice.paymentId ? paymentRepository.findById(invoice.paymentId) : null,
  ]);
  const ordered = new Map<string, number>();
  for (const o of orders) for (const l of o?.lines ?? []) ordered.set(l.itemId, (ordered.get(l.itemId) ?? 0) + l.qty);
  // Ordered items left off the invoice come back as 0 so they can be added again.
  const missing = [...ordered.keys()].filter((itemId) => !invoice.lines.some((l) => l.itemId === itemId));

  return (
    <>
      <BackLink href={`/admin/invoices/${id}`}>{invoice.number}</BackLink>
      <PageHeader title={`Edit ${invoice.number}`} />
      <InvoiceEditor
        customerName={data.customer?.name ?? ""}
        locations={data.locations}
        items={data.items}
        priceLists={data.priceLists}
        orderNumbers={orders.flatMap((o) => (o ? [o.number] : []))}
        initial={{
          customerId: invoice.customerId,
          locationId: invoice.locationId,
          date: invoice.date,
          deliveryDate: invoice.deliveryDate,
          orderIds: invoice.orderIds,
          paymentType: invoice.paymentType,
          paidNow: Boolean(invoice.paymentId),
          paymentMode: payment?.mode ?? "cash",
          discount: invoice.discount ? String(invoice.discount) : "",
          notes: invoice.notes,
          lines: [
            ...invoice.lines.map((l) => ({ itemId: l.itemId, qty: String(l.qty), rate: String(l.rate), ordered: ordered.get(l.itemId) ?? null })),
            ...missing.map((itemId) => {
              const item = data.items.find((i) => i.id === itemId);
              return { itemId, qty: "0", rate: String(item?.defaultRate ?? 0), ordered: ordered.get(itemId) ?? null };
            }),
          ],
        }}
        action={updateInvoiceAction.bind(null, id)}
        submitLabel="Save invoice"
      />
    </>
  );
}
