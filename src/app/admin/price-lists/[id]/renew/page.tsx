import { notFound } from "next/navigation";

import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { addDays, addMonths, daysBetween, todayIso } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { itemRepository } from "@/modules/catalog/repository";
import { RenewForm } from "@/modules/pricing/components/renew-form";
import { priceListRepository } from "@/modules/pricing/repository";

export const metadata = { title: "Renew price list" };

export default async function RenewPage({ params }: PageProps<"/admin/price-lists/[id]/renew">) {
  await requireManager();
  const { id } = await params;
  const [list, items] = await Promise.all([priceListRepository.findById(id), itemRepository.findMany()]);
  if (!list) notFound();

  const today = todayIso();
  // Continue the day after this list ends, or from today if that has passed.
  const nextDay = list.validTo ? addDays(list.validTo, 1) : today;
  const defaultFrom = nextDay > today ? nextDay : today;
  // Keep the same length in months as the old list (3 months when open-ended).
  const months = list.validTo
    ? Math.max(1, Math.round((daysBetween(list.validFrom, list.validTo) + 1) / 30.4))
    : 3;
  const defaultTo = addDays(addMonths(defaultFrom, months), -1);

  const nameById = new Map(items.map((i) => [i.id, i.name]));
  const sample = list.entries.slice(0, 4).map((e) => ({ name: nameById.get(e.itemId) ?? e.itemId, rate: e.rate }));

  return (
    <>
      <BackLink href={`/admin/price-lists/${id}`}>{list.name}</BackLink>
      <PageHeader
        title="Renew price list"
        description={`Copy "${list.name}" (${formatDate(list.validFrom)} – ${list.validTo ? formatDate(list.validTo) : "no end"}) to a new period.`}
      />
      <RenewForm list={list} defaultFrom={defaultFrom} defaultTo={defaultTo} sample={sample} />
    </>
  );
}
