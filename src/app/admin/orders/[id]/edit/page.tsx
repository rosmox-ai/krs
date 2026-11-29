import { notFound, redirect } from "next/navigation";

import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { updateOrderAction } from "@/modules/orders/actions";
import { OrderBuilder } from "@/modules/orders/components/order-builder";
import { getOrderBuilderData } from "@/modules/orders/queries";
import { orderRepository } from "@/modules/orders/repository";
import { ownerCanEdit } from "@/modules/orders/rules";

export const metadata = { title: "Edit order" };

export default async function EditOrderPage({ params }: PageProps<"/admin/orders/[id]/edit">) {
  await requireManager();
  const { id } = await params;
  const order = await orderRepository.findById(id);
  if (!order) notFound();
  if (!ownerCanEdit(order.status)) redirect(`/admin/orders/${id}`);
  const data = await getOrderBuilderData({
    customerId: order.customerId,
    includeItemIds: order.lines.map((l) => l.itemId),
  });

  return (
    <>
      <BackLink href={`/admin/orders/${id}`}>Back to order</BackLink>
      <PageHeader title={`Edit ${order.number}`} description={data.customers[0]?.name} />
      <OrderBuilder
        mode="owner"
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
        action={updateOrderAction.bind(null, order.id)}
        submitLabel="Save changes"
      />
    </>
  );
}
