import { CheckCircle2, MapPin, Pencil, Phone, ReceiptText, User } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { formatDay } from "@/lib/format";
import { formatDateTime, OrderLinesCard, OrderProgress } from "@/modules/orders/components/order-parts";
import { OrderStatusBadge } from "@/modules/orders/components/order-status-badge";
import { OrderStatusActions } from "@/modules/orders/components/status-actions";
import { getOrderDetail } from "@/modules/orders/queries";
import { ownerCanEdit } from "@/modules/orders/rules";
import { orderStatusLabel } from "@/modules/orders/status";

export const metadata = { title: "Order" };

const sourceText = { client: "Placed by the customer online", owner: "Added by you", whatsapp: "From WhatsApp" };

export default async function AdminOrderPage({ params, searchParams }: PageProps<"/admin/orders/[id]">) {
  await requireManager();
  const [{ id }, { created, saved }] = await Promise.all([params, searchParams]);
  const detail = await getOrderDetail(id);
  if (!detail) notFound();
  const { order, customer, location, lines, estimatedTotal, history, placedBy } = detail;
  const backHref = `/admin/orders?date=${order.deliveryDate}`;

  return (
    <>
      <BackLink href={backHref}>Orders for {formatDay(order.deliveryDate)}</BackLink>
      <PageHeader
        title={customer?.name ?? "Order"}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {location?.name}
            </span>
            <span>· {formatDay(order.deliveryDate)} · {order.number}</span>
            <OrderStatusBadge status={order.status} />
          </span>
        }
        actions={
          <>
            {order.invoiceId ? (
              <ButtonLink href={`/admin/invoices/${order.invoiceId}`} variant="secondary">
                <ReceiptText /> View invoice
              </ButtonLink>
            ) : order.status !== "cancelled" ? (
              <ButtonLink href={`/admin/invoices/new?order=${order.id}`} variant={order.status === "delivered" ? "primary" : "secondary"}>
                <ReceiptText /> Create invoice
              </ButtonLink>
            ) : null}
            {ownerCanEdit(order.status) && !order.invoiceId ? (
              <ButtonLink href={`/admin/orders/${order.id}/edit`} variant="secondary">
                <Pencil /> Edit order
              </ButtonLink>
            ) : null}
          </>
        }
      />

      {created || saved ? (
        <Card className="mb-4 border-success/30 bg-success-soft">
          <CardBody className="flex items-start gap-3 py-3 text-sm text-success sm:py-3">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            {created ? "Order created." : "Changes saved."}
          </CardBody>
        </Card>
      ) : null}

      <Card className="mb-4">
        <CardBody className="space-y-5">
          <OrderProgress status={order.status} history={history} />
          <OrderStatusActions orderId={order.id} status={order.status} />
        </CardBody>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <OrderLinesCard lines={lines} total={estimatedTotal} note={order.notes ? `Note: ${order.notes}` : undefined} />
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Delivery" />
            <CardBody className="space-y-2 pt-3 text-sm">
              {customer ? (
                <Link href={`/admin/customers/${customer.id}`} className="block font-medium hover:text-brand">
                  {customer.name}
                </Link>
              ) : null}
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted" />
                <span>
                  {location?.name}
                  {location?.address ? <span className="block text-muted">{location.address}</span> : null}
                </span>
              </p>
              {location?.contactName ? (
                <p className="flex items-center gap-2">
                  <User className="size-4 text-muted" /> {location.contactName}
                </p>
              ) : null}
              {location?.phone ? (
                <a href={`tel:${location.phone}`} className="flex items-center gap-2 hover:text-brand">
                  <Phone className="size-4 text-muted" /> {location.phone}
                </a>
              ) : null}
              {location?.route ? <Badge>Route: {location.route}</Badge> : null}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="History" description={sourceText[order.source]} />
            <CardBody className="pt-3">
              <ol className="space-y-2 text-sm">
                {history.map((h, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span>
                      <span className="font-medium">{orderStatusLabel[h.status]}</span>
                      <span className="text-muted"> by {i === 0 ? placedBy : h.by}</span>
                    </span>
                    <span className="shrink-0 text-muted">{formatDateTime(h.at)}</span>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
