import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { ItemForm } from "@/modules/catalog/components/item-form";
import { getCatalog } from "@/modules/catalog/queries";

export const metadata = { title: "Add item" };

export default async function NewItemPage() {
  await requireManager();
  const { categories, units } = await getCatalog();
  return (
    <>
      <BackLink href="/admin/items">Items</BackLink>
      <PageHeader title="Add item" />
      <ItemForm categories={categories} units={units} />
    </>
  );
}
