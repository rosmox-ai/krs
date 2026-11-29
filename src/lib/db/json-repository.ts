import "server-only";

import type { z } from "zod";

import { newId } from "./ids";
import { store, type CollectionName } from "./json-store";
import {
  NotFoundError,
  type CreateInput,
  type Entity,
  type FindManyOptions,
  type Repository,
  type SortSpec,
  type UpdateInput,
} from "./types";

function matches<T>(row: T, where?: Partial<T>): boolean {
  if (!where) return true;
  return Object.entries(where).every(
    ([key, value]) => value === undefined || row[key as keyof T] === value,
  );
}

function compare<T>(a: T, b: T, specs: SortSpec<T>[]): number {
  for (const { field, direction = "asc" } of specs) {
    const av = a[field] as unknown as string | number;
    const bv = b[field] as unknown as string | number;
    if (av === bv) continue;
    const res = av > bv ? 1 : -1;
    return direction === "asc" ? res : -res;
  }
  return 0;
}

/**
 * Repository backed by the JSON/in-memory store. Records are validated with
 * the module's schema on every write, so bad data never reaches storage.
 * Returned objects are copies; mutate through update().
 */
export function createJsonRepository<T extends Entity>(
  collection: CollectionName,
  schema: z.ZodType<T>,
  idPrefix: string,
): Repository<T> {
  const rows = () => store.all(collection) as unknown as T[];

  return {
    async findMany(options: FindManyOptions<T> = {}) {
      let result = rows().filter((r) => matches(r, options.where));
      if (options.orderBy) {
        const specs = Array.isArray(options.orderBy) ? options.orderBy : [options.orderBy];
        result = [...result].sort((a, b) => compare(a, b, specs));
      }
      if (options.limit) result = result.slice(0, options.limit);
      return structuredClone(result);
    },

    async findById(id) {
      const row = rows().find((r) => r.id === id);
      return row ? structuredClone(row) : null;
    },

    async findFirst(where) {
      const row = rows().find((r) => matches(r, where));
      return row ? structuredClone(row) : null;
    },

    async create(input: CreateInput<T>) {
      const now = new Date().toISOString();
      const record = schema.parse({
        ...input,
        id: input.id ?? newId(idPrefix),
        createdAt: now,
        updatedAt: now,
      });
      store.replace(collection, [...(rows() as never[]), record as never]);
      return structuredClone(record);
    },

    async update(id, patch: UpdateInput<T>) {
      const current = rows().find((r) => r.id === id);
      if (!current) throw new NotFoundError(collection, id);
      const record = schema.parse({
        ...current,
        ...patch,
        id,
        createdAt: current.createdAt,
        updatedAt: new Date().toISOString(),
      });
      store.replace(
        collection,
        rows().map((r) => (r.id === id ? record : r)) as never[],
      );
      return structuredClone(record);
    },

    async delete(id) {
      store.replace(
        collection,
        rows().filter((r) => r.id !== id) as never[],
      );
    },
  };
}
