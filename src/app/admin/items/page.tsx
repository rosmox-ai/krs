import { Plus } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { ItemsTable } from "@/modules/catalog/components/items-table";
import { getCatalog } from "@/modules/catalog/queries";

export const metadata = { title: "Items" };

export default async function ItemsPage() {
  await requireManager();
  const { items, categories } = await getCatalog();
  const savedRates = Object.fromEntries(items.map((i) => [i.id, String(i.defaultRate)]));
  const activeCount = items.filter((i) => i.active).length;

  return (
    <>
      <PageHeader
        title="Items"
        description={`${activeCount} items for sale. Change a rate and press Save.`}
        actions={
          <ButtonLink href="/admin/items/new">
            <Plus /> Add item
          </ButtonLink>
        }
      />
      <ItemsTable items={items} categories={categories} savedRates={savedRates} />
    </>
  );
}
