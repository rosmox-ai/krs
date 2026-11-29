import "server-only";

import { categoryRepository, itemRepository, unitRepository } from "./repository";

export type ItemRow = {
  id: string;
  code: string;
  name: string;
  categoryId: string;
  unitSymbol: string;
  /** Whether quantities can have decimals (Kg) or must be whole (Pc). */
  allowDecimal: boolean;
  aliases: string[];
  defaultRate: number;
  active: boolean;
};

export async function getCatalog() {
  const [items, categories, units] = await Promise.all([
    itemRepository.findMany({ orderBy: { field: "sortOrder" } }),
    categoryRepository.findMany({ orderBy: { field: "sortOrder" } }),
    unitRepository.findMany(),
  ]);
  const unitById = new Map(units.map((u) => [u.id, u]));
  const rows: ItemRow[] = items.map((i) => ({
    id: i.id,
    code: i.code,
    name: i.name,
    categoryId: i.categoryId,
    unitSymbol: unitById.get(i.unitId)?.symbol ?? i.unitId,
    allowDecimal: unitById.get(i.unitId)?.allowDecimal ?? true,
    aliases: i.aliases ?? [],
    defaultRate: i.defaultRate,
    active: i.active,
  }));
  return { items: rows, categories, units };
}
