import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { PasteOrder } from "@/modules/orders/components/paste-order";
import { getOrderBuilderData } from "@/modules/orders/queries";

export const metadata = { title: "Paste from WhatsApp" };

export default async function PasteOrderPage() {
  await requireManager();
  const data = await getOrderBuilderData();
  return (
    <>
      <BackLink href="/admin/orders">Orders</BackLink>
      <PageHeader
        title="Paste from WhatsApp"
        description="Turn a customer's WhatsApp list into an order in a few taps."
      />
      <PasteOrder customers={data.customers} items={data.items} priceLists={data.priceLists} today={todayIso()} />
    </>
  );
}
