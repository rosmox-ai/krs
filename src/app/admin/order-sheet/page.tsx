import { DateNav } from "@/components/ui/date-nav";
import { PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { businessRepository } from "@/modules/business/repository";
import { OrderSheetView } from "@/modules/orders/components/order-sheet-view";
import { getOrderSheet } from "@/modules/orders/sheet";

export const metadata = { title: "Order sheet" };

export default async function OrderSheetPage({ searchParams }: PageProps<"/admin/order-sheet">) {
  await requireManager();
  const params = await searchParams;
  const today = todayIso();
  const date = typeof params.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today;
  const [sheet, business] = await Promise.all([getOrderSheet(date), businessRepository.get()]);

  return (
    <>
      {/* The printed book is A3 landscape, like the paper one. */}
      <style>{`@media print { @page { size: A3 landscape; margin: 8mm; } }`}</style>
      <div className="no-print">
        <PageHeader
          title="Order sheet"
          description="Every item for every location on one sheet. Tap a quantity when it is packed."
          actions={
            <DateNav
              date={date}
              today={today}
              hrefFor={(d) => (d === today ? "/admin/order-sheet" : `/admin/order-sheet?date=${d}`)}
            />
          }
        />
      </div>
      <OrderSheetView key={date} sheet={sheet} date={date} businessName={business.name} />
    </>
  );
}
