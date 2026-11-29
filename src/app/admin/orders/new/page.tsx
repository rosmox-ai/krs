import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { addDays, todayIso } from "@/lib/dates";
import { createOrderAction } from "@/modules/orders/actions";
import { OrderBuilder } from "@/modules/orders/components/order-builder";
import { getOrderBuilderData } from "@/modules/orders/queries";

export const metadata = { title: "New order" };

export default async function NewOrderPage({ searchParams }: PageProps<"/admin/orders/new">) {
  await requireManager();
  const [{ customer }, data] = await Promise.all([searchParams, getOrderBuilderData()]);
  const today = todayIso();
  const preset = data.customers.find((c) => c.id === customer);

  return (
    <>
      <BackLink href="/admin/orders">Orders</BackLink>
      <PageHeader title="New order" description="Add an order for a customer, e.g. from a phone call." />
      <OrderBuilder
        mode="owner"
        customers={data.customers}
        items={data.items}
        categories={data.categories}
        priceLists={data.priceLists}
        lastOrders={data.lastOrders}
        openOrders={data.openOrders}
        today={today}
        initial={{
          customerId: preset?.id ?? "",
          locationId: preset?.locations[0]?.id ?? "",
          deliveryDate: addDays(today, 1),
          notes: "",
          qty: {},
        }}
        action={createOrderAction}
        submitLabel="Create order"
      />
    </>
  );
}
