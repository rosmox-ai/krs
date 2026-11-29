import "server-only";

import fs from "node:fs";
import path from "node:path";

import { buildSeed, type SeedData } from "./seed";

/**
 * Prototype storage: all collections live in memory, loaded from the seed
 * files. When DATA_PERSIST is not "false", every write is also saved to
 * data/runtime/db.json so the demo survives a restart. Delete that file (or
 * run `pnpm db:reset`) to go back to the seed.
 *
 * Only the repository layer talks to this module.
 */

export type CollectionName = keyof SeedData;
type Row = Record<string, unknown> & { id: string };
type Data = Record<CollectionName, Row[]>;

const RUNTIME_FILE = path.join(process.cwd(), "data", "runtime", "db.json");
const persistEnabled = process.env.DATA_PERSIST !== "false";

// Keep one instance across hot reloads in development.
const globalStore = globalThis as unknown as { __krsStore?: Data };

function load(): Data {
  const seed = buildSeed() as Data;
  if (persistEnabled && fs.existsSync(RUNTIME_FILE)) {
    try {
      const saved = JSON.parse(fs.readFileSync(RUNTIME_FILE, "utf8")) as Partial<Data>;
      // Collections added to the seed later still appear.
      return { ...seed, ...saved };
    } catch (err) {
      console.warn("[store] Could not read runtime data, starting from seed:", err);
    }
  }
  return seed;
}

function data(): Data {
  globalStore.__krsStore ??= load();
  return globalStore.__krsStore;
}

function persist() {
  if (!persistEnabled) return;
  try {
    fs.mkdirSync(path.dirname(RUNTIME_FILE), { recursive: true });
    const tmp = `${RUNTIME_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data(), null, 2));
    fs.renameSync(tmp, RUNTIME_FILE);
  } catch (err) {
    // Read-only hosts (e.g. serverless) keep working in memory only.
    console.warn("[store] Could not save data, keeping it in memory:", err);
  }
}

export const store = {
  all(collection: CollectionName): Row[] {
    return data()[collection];
  },
  replace(collection: CollectionName, rows: Row[]) {
    data()[collection] = rows;
    persist();
  },
  reset() {
    globalStore.__krsStore = buildSeed() as Data;
    persist();
  },
};
