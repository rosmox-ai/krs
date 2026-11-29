import { randomBytes } from "node:crypto";

/** Short, URL-safe, prefixed ids, e.g. "itm_k3j9x2ab1c". */
export function newId(prefix: string): string {
  return `${prefix}_${randomBytes(8).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10)}`;
}
