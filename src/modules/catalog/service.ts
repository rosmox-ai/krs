import "server-only";

import { RuleError } from "@/lib/forms";

import { itemRepository } from "./repository";
import type { ItemInput } from "./schema";

async function assertUnique(input: ItemInput, exceptId?: string) {
  const items = await itemRepository.findMany();
  const others = items.filter((i) => i.id !== exceptId);
  const name = input.name.toLowerCase();
  if (others.some((i) => i.name.toLowerCase() === name)) {
    throw new RuleError("An item with this name already exists", "name");
  }
  if (input.code && others.some((i) => i.code.toLowerCase() === input.code.toLowerCase())) {
    throw new RuleError("This code is already used by another item", "code");
  }
  return items;
}

function nextCode(codes: string[]) {
  const numbers = codes.map(Number).filter(Number.isInteger);
  return String((numbers.length ? Math.max(...numbers) : 0) + 1);
}

export async function createItem(input: ItemInput) {
  const items = await assertUnique(input);
  return itemRepository.create({
    ...input,
    code: input.code || nextCode(items.map((i) => i.code)),
    sortOrder: Math.max(0, ...items.map((i) => i.sortOrder)) + 1,
  });
}

export async function updateItem(id: string, input: ItemInput) {
  const items = await assertUnique(input, id);
  const current = items.find((i) => i.id === id);
  if (!current) throw new RuleError("This item no longer exists");
  return itemRepository.update(id, { ...input, code: input.code || current.code });
}

export async function updateDefaultRates(changes: { id: string; rate: number }[]) {
  for (const { id, rate } of changes) {
    await itemRepository.update(id, { defaultRate: rate });
  }
}

/** Teach the app another name for an item (from a pasted order). */
export async function addItemAlias(itemId: string, alias: string) {
  const item = await itemRepository.findById(itemId);
  const name = alias.trim().toLowerCase();
  if (!item || !name || name === item.name.toLowerCase()) return;
  const aliases = item.aliases ?? [];
  if (aliases.includes(name)) return;
  await itemRepository.update(itemId, { aliases: [...aliases, name] });
}
