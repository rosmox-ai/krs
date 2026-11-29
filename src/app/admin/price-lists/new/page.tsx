import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { customerRepository } from "@/modules/customers/repository";
import { PriceListCreateForm } from "@/modules/pricing/components/price-list-create-form";
import { priceListRepository } from "@/modules/pricing/repository";

export const metadata = { title: "New price list" };

export default async function NewPriceListPage({ searchParams }: PageProps<"/admin/price-lists/new">) {
  await requireManager();
  const { customer } = await searchParams;
  const [customers, lists] = await Promise.all([customerRepository.listActive(), priceListRepository.findMany()]);
  const withLists = new Set(lists.map((l) => l.customerId));
  const defaultCustomerId =
    typeof customer === "string" && customers.some((c) => c.id === customer) ? customer : undefined;

  return (
    <>
      <BackLink href={defaultCustomerId ? `/admin/customers/${defaultCustomerId}` : "/admin/price-lists"}>
        Back
      </BackLink>
      <PageHeader title="New price list" description="Agree rates with a customer for a period." />
      <PriceListCreateForm
        today={todayIso()}
        defaultCustomerId={defaultCustomerId}
        customers={customers.map((c) => ({ id: c.id, name: c.name, hasList: withLists.has(c.id) }))}
      />
    </>
  );
}
