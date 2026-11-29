import { CheckCircle2, MapPin, Pencil, ReceiptText, RotateCcw } from "lucide-react";
import { notFound } from "next/navigation";

import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { BackLink, PageHeader } from "@/components/ui/page";
import { requireClient } from "@/lib/auth/session";
import { formatDay } from "@/lib/format";
import { cancelOwnOrderAction } from "@/modules/orders/actions";
import { CancelOrderButton } from "@/modules/orders/components/cancel-order-button";
import { OrderLinesCard, OrderProgress } from "@/modules/orders/components/order-parts";
import { OrderStatusBadge } from "@/modules/orders/components/order-status-badge";
import { getOrderDetail } from "@/modules/orders/queries";
import { customerCanEdit } from "@/modules/orders/rules";

export const metadata = { title: "Order" };

export default async function PortalOrderPage({ params, searchParams }: PageProps<"/portal/orders/[id]">) {
  const user = await requireClient();
  const [{ id }, { placed, saved }] = await Promise.all([params, searchParams]);
  const detail = await getOrderDetail(id);
  // Another customer's order looks the same as a missing one.
  if (!detail || detail.order.customerId !== user.customerId) notFound();
  const { order, location, lines, estimatedTotal, history } = detail;
  const editable = customerCanEdit(order.status);

  return (
    <>
      <BackLink href="/portal/orders">My orders</BackLink>
      <PageHeader
        title={`Delivery ${formatDay(order.deliveryDate)}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {location?.name}
            </span>
            <span>· {order.number}</span>
            <OrderStatusBadge status={order.status} />
          </span>
        }
        actions={
          <>
            {order.invoiceId ? (
              <ButtonLink href={`/portal/invoices/${order.invoiceId}`}>
                <ReceiptText /> View invoice
              </ButtonLink>
            ) : null}
            <ButtonLink href={`/portal/new?location=${order.locationId}&repeat=${order.id}`} variant="secondary">
              <RotateCcw /> Order again
            </ButtonLink>
          </>
        }
      />

      {placed || saved ? (
        <Card className="mb-4 border-success/30 bg-success-soft">
          <CardBody className="flex items-start gap-3 py-3 text-sm text-success sm:py-3">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            {placed
              ? "Order placed. We'll confirm it soon. You can still change it until then."
              : "Changes saved."}
          </CardBody>
        </Card>
      ) : null}

      <Card className="mb-4">
        <CardBody>
          <OrderProgress status={order.status} history={history} />
        </CardBody>
      </Card>

      <OrderLinesCard lines={lines} total={estimatedTotal} note={order.notes ? `Note: ${order.notes}` : undefined} />

      {editable ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <ButtonLink href={`/portal/orders/${order.id}/edit`} variant="secondary">
            <Pencil /> Change order
          </ButtonLink>
          <CancelOrderButton action={cancelOwnOrderAction.bind(null, order.id)} />
        </div>
      ) : order.status !== "cancelled" && order.status !== "delivered" ? (
        <p className="mt-4 text-sm text-muted">This order is confirmed. To change it, please call us.</p>
      ) : null}
    </>
  );
}
