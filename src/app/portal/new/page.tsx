import { PageHeader } from "@/components/ui/page";
import { requireClient } from "@/lib/auth/session";
import { addDays, todayIso } from "@/lib/dates";
import { placeOrderAction } from "@/modules/orders/actions";
import { OrderBuilder } from "@/modules/orders/components/order-builder";
import { getOrderBuilderData } from "@/modules/orders/queries";
import { orderRepository } from "@/modules/orders/repository";

export const metadata = { title: "New order" };

export default async function NewOrderPage({ searchParams }: PageProps<"/portal/new">) {
  const user = await requireClient();
  const [{ location, repeat }, data] = await Promise.all([
    searchParams,
    getOrderBuilderData({ customerId: user.customerId }),
  ]);
  const today = todayIso();
  const customer = data.customers[0];
  const locationId =
    typeof location === "string" && customer?.locations.some((l) => l.id === location)
      ? location
      : (customer?.locations[0]?.id ?? "");
  // "Order again" from an old order fills in its items.
  const repeated = typeof repeat === "string" ? await orderRepository.findById(repeat) : null;
  const available = new Set(data.items.map((i) => i.id));
  const repeatLines =
    repeated?.customerId === user.customerId ? repeated.lines.filter((l) => available.has(l.itemId)) : [];

  return (
    <>
      <PageHeader title="New order" description="Pick the location, the day and the quantities." />
      <OrderBuilder
        mode="client"
        customers={data.customers}
        items={data.items}
        categories={data.categories}
        priceLists={data.priceLists}
        lastOrders={data.lastOrders}
        openOrders={data.openOrders}
        today={today}
        initial={{
          customerId: user.customerId,
          locationId,
          deliveryDate: addDays(today, 1),
          notes: "",
          qty: Object.fromEntries(repeatLines.map((l) => [l.itemId, String(l.qty)])),
        }}
        action={placeOrderAction}
        submitLabel="Place order"
      />
    </>
  );
}
