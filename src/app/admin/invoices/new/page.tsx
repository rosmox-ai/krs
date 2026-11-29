import { ReceiptText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { BackLink, EmptyState, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { formatDay } from "@/lib/format";
import { customerRepository, locationRepository } from "@/modules/customers/repository";
import { createInvoiceAction } from "@/modules/invoices/actions";
import { InvoiceEditor } from "@/modules/invoices/components/invoice-editor";
import { getInvoiceEditorData, listBillableGroups } from "@/modules/invoices/queries";
import { draftInvoiceLines, getBillableOrders } from "@/modules/invoices/service";
import { orderRepository } from "@/modules/orders/repository";

export const metadata = { title: "New invoice" };

export default async function NewInvoicePage({ searchParams }: PageProps<"/admin/invoices/new">) {
  await requireManager();
  const params = await searchParams;
  const today = todayIso();

  // Where to bill: an order, a location + day, or a customer (no order).
  let locationId = typeof params.location === "string" ? params.location : null;
  let deliveryDate = typeof params.date === "string" ? params.date : today;
  if (typeof params.order === "string") {
    const order = await orderRepository.findById(params.order);
    if (!order) notFound();
    locationId = order.locationId;
    deliveryDate = order.deliveryDate;
  }
  let customerId = typeof params.customer === "string" ? params.customer : null;
  if (locationId) customerId = (await locationRepository.findById(locationId))?.customerId ?? null;

  if (!customerId) return <ChooseWhatToBill />;

  const [data, orders] = await Promise.all([
    getInvoiceEditorData(customerId),
    locationId ? getBillableOrders(locationId, deliveryDate) : Promise.resolve([]),
  ]);
  if (!data.customer) notFound();

  const ordered = orders.flatMap((o) => o.lines);
  const lines = await draftInvoiceLines(customerId, ordered, deliveryDate);
  const orderedQty = new Map<string, number>();
  for (const l of ordered) orderedQty.set(l.itemId, (orderedQty.get(l.itemId) ?? 0) + l.qty);

  return (
    <>
      <BackLink href="/admin/invoices">Invoices</BackLink>
      <PageHeader title="New invoice" description={`${data.customer.name} · ${formatDay(deliveryDate)}`} />
      <InvoiceEditor
        customerName={data.customer.name}
        locations={data.locations}
        items={data.items}
        priceLists={data.priceLists}
        orderNumbers={orders.map((o) => o.number)}
        initial={{
          customerId,
          locationId: locationId ?? data.locations[0]?.id ?? "",
          date: deliveryDate > today ? today : deliveryDate,
          deliveryDate,
          orderIds: orders.map((o) => o.id),
          paymentType: data.customer.billingType,
          paidNow: data.customer.billingType === "cash",
          paymentMode: "cash",
          discount: "",
          notes: "",
          lines: lines.map((l) => ({
            itemId: l.itemId,
            qty: String(l.qty),
            rate: String(l.rate),
            ordered: orderedQty.get(l.itemId) ?? null,
          })),
        }}
        action={createInvoiceAction}
        submitLabel="Create invoice"
      />
    </>
  );
}

async function ChooseWhatToBill() {
  const [groups, customers] = await Promise.all([listBillableGroups(), customerRepository.listActive()]);
  return (
    <>
      <BackLink href="/admin/invoices">Invoices</BackLink>
      <PageHeader title="New invoice" description="Bill delivered orders, or make an invoice without an order." />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Orders to bill" description="One invoice per location and delivery day." />
          <CardBody className="pt-3">
            {groups.length === 0 ? (
              <EmptyState icon={ReceiptText} title="Everything is billed" className="py-8" />
            ) : (
              <ul className="space-y-2">
                {groups.map((g) => (
                  <li key={g.key}>
                    <Link
                      href={`/admin/invoices/new?location=${g.locationId}&date=${g.deliveryDate}`}
                      className="flex items-center gap-3 rounded-lg border border-border p-3 hover:border-brand/40"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{g.customerName}</div>
                        <div className="truncate text-sm text-muted">
                          {g.locationName} · {formatDay(g.deliveryDate)} · {g.orderNumbers.join(", ")}
                        </div>
                      </div>
                      <span className="text-sm font-medium text-brand">Bill</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Without an order" description="For a walk-in sale or a phone order you did not enter." />
          <CardBody className="pt-3">
            <ul className="space-y-1">
              {customers.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/invoices/new?customer=${c.id}`} className="block rounded-lg px-2 py-2 text-sm hover:bg-surface-muted">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
