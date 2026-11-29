import { notFound } from "next/navigation";

import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { ItemForm } from "@/modules/catalog/components/item-form";
import { getCatalog } from "@/modules/catalog/queries";
import { itemRepository } from "@/modules/catalog/repository";

export const metadata = { title: "Edit item" };

export default async function EditItemPage({ params }: PageProps<"/admin/items/[id]">) {
  await requireManager();
  const { id } = await params;
  const [item, { categories, units }] = await Promise.all([itemRepository.findById(id), getCatalog()]);
  if (!item) notFound();

  return (
    <>
      <BackLink href="/admin/items">Items</BackLink>
      <PageHeader title={item.name} description={`Code ${item.code}`} />
      <ItemForm item={item} categories={categories} units={units} />
    </>
  );
}
