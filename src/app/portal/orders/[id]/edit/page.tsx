import { notFound, redirect } from "next/navigation";

import { BackLink, PageHeader } from "@/components/ui/page";
import { requireClient } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { updateOwnOrderAction } from "@/modules/orders/actions";
import { OrderBuilder } from "@/modules/orders/components/order-builder";
import { getOrderBuilderData } from "@/modules/orders/queries";
import { orderRepository } from "@/modules/orders/repository";
import { customerCanEdit } from "@/modules/orders/rules";

export const metadata = { title: "Change order" };

export default async function EditOwnOrderPage({ params }: PageProps<"/portal/orders/[id]/edit">) {
  const user = await requireClient();
  const { id } = await params;
  const order = await orderRepository.findById(id);
  if (!order || order.customerId !== user.customerId) notFound();
  if (!customerCanEdit(order.status)) redirect(`/portal/orders/${id}`);
  const data = await getOrderBuilderData({
    customerId: user.customerId,
    includeItemIds: order.lines.map((l) => l.itemId),
  });

  return (
    <>
      <BackLink href={`/portal/orders/${id}`}>Back to order</BackLink>
      <PageHeader title={`Change ${order.number}`} />
      <OrderBuilder
        mode="client"
        editingId={order.id}
        customers={data.customers}
        items={data.items}
        categories={data.categories}
        priceLists={data.priceLists}
        openOrders={data.openOrders}
        today={todayIso()}
        initial={{
          customerId: order.customerId,
          locationId: order.locationId,
          deliveryDate: order.deliveryDate,
          notes: order.notes,
          qty: Object.fromEntries(order.lines.map((l) => [l.itemId, String(l.qty)])),
        }}
        action={updateOwnOrderAction.bind(null, order.id)}
        submitLabel="Save changes"
      />
    </>
  );
}
