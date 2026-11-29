import { z } from "zod";

/** Fields every stored record has. */
export const entitySchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Entity = z.infer<typeof entitySchema>;

/** Input for creating a record: everything except managed fields (id is optional). */
export type CreateInput<T extends Entity> = Omit<T, "id" | "createdAt" | "updatedAt"> & {
  id?: string;
};

export type UpdateInput<T extends Entity> = Partial<Omit<T, "id" | "createdAt" | "updatedAt">>;

export type SortSpec<T> = { field: keyof T; direction?: "asc" | "desc" };

export type FindManyOptions<T> = {
  /** Equality match on top-level fields. */
  where?: Partial<T>;
  orderBy?: SortSpec<T> | SortSpec<T>[];
  limit?: number;
};

/**
 * Storage-agnostic repository contract. The prototype uses a JSON/in-memory
 * implementation; a database implementation can replace it without touching
 * services or UI. Anything more specific than equality filters belongs in a
 * module repository method so it can be rewritten as a real query later.
 */
export interface Repository<T extends Entity> {
  findMany(options?: FindManyOptions<T>): Promise<T[]>;
  findById(id: string): Promise<T | null>;
  findFirst(where: Partial<T>): Promise<T | null>;
  create(input: CreateInput<T>): Promise<T>;
  update(id: string, patch: UpdateInput<T>): Promise<T>;
  delete(id: string): Promise<void>;
}

export class NotFoundError extends Error {
  constructor(collection: string, id: string) {
    super(`${collection} "${id}" not found`);
    this.name = "NotFoundError";
  }
}
