/**
 * Reads a free-text order list (as customers send on WhatsApp) and matches
 * each line to an item. Pure and synchronous, so it runs in the browser as
 * the owner pastes.
 *
 * Handles lines like:
 *   "Onion 10kg", "10 kg onion", "1. Tomato - 5", "Bhindi: 3 kgs",
 *   "coriander 500g", "eggs 2 dozen", "Banana leaf 50 nos", "Onion 10, Potato 5"
 */

export type ParseItem = { id: string; name: string; aliases: string[]; allowDecimal: boolean };

export type ParsedLine = {
  /** The text as typed. */
  raw: string;
  /** The name part, cleaned (used to learn new names). */
  text: string;
  qty: number | null;
  itemId: string | null;
  /** How sure the match is: exact name/alias, close, or none. */
  match: "exact" | "close" | "none";
};

export type ParseResult = {
  lines: ParsedLine[];
  /** Lines that are not items (greetings, delivery notes). */
  other: string[];
};

const UNIT_WORDS: Record<string, { factor: number }> = {
  kg: { factor: 1 }, kgs: { factor: 1 }, kilo: { factor: 1 }, kilos: { factor: 1 }, k: { factor: 1 },
  g: { factor: 0.001 }, gm: { factor: 0.001 }, gms: { factor: 0.001 }, gram: { factor: 0.001 }, grams: { factor: 0.001 }, gr: { factor: 0.001 },
  pc: { factor: 1 }, pcs: { factor: 1 }, piece: { factor: 1 }, pieces: { factor: 1 }, no: { factor: 1 }, nos: { factor: 1 }, n: { factor: 1 },
  bunch: { factor: 1 }, bunches: { factor: 1 }, bag: { factor: 1 }, bags: { factor: 1 }, box: { factor: 1 },
  dozen: { factor: 12 }, dz: { factor: 12 }, doz: { factor: 12 },
};
const UNIT_PATTERN = Object.keys(UNIT_WORDS).sort((a, b) => b.length - a.length).join("|");

const NUMBER = String.raw`(\d+(?:[.,]\d+)?|\d+\s*\/\s*\d+|½|¼|¾|half|quarter)`;
// Quantity with optional unit, as a whole word: "10kg", "10 kg", "½ kg", "2 dozen".
const QTY_RE = new RegExp(String.raw`(?:^|\s|[-:x×=@])${NUMBER}\s*(${UNIT_PATTERN})?(?=$|[\s.,)])`, "i");

function toNumber(text: string): number {
  const t = text.toLowerCase().replace(/\s+/g, "");
  if (t === "½" || t === "half") return 0.5;
  if (t === "¼" || t === "quarter") return 0.25;
  if (t === "¾") return 0.75;
  if (t.includes("/")) {
    const [a, b] = t.split("/").map(Number);
    return b ? a / b : Number.NaN;
  }
  return Number(t.replace(",", "."));
}

export function normalizeName(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function singular(word: string) {
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.endsWith("oes")) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) return word.slice(0, -1);
  return word;
}

function stem(text: string) {
  return normalizeName(text).split(" ").map(singular).join(" ");
}

function editDistance(a: string, b: string) {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** 0..1, how well `query` names `candidate`. */
function score(query: string, candidate: string) {
  if (!query || !candidate) return 0;
  if (query === candidate) return 1;
  const qWords = query.split(" ");
  const cWords = candidate.split(" ");
  // "brinjal" → "brinjal round": every query word is in the candidate.
  if (qWords.every((w) => cWords.includes(w))) return 0.85 - 0.05 * (cWords.length - qWords.length);
  if (cWords.every((w) => qWords.includes(w))) return 0.8;
  // Typos: "tomatoe", "corriander", "cabage".
  const distance = editDistance(query, candidate);
  const similarity = 1 - distance / Math.max(query.length, candidate.length);
  return similarity >= 0.75 ? similarity * 0.9 : 0;
}

type Candidate = { id: string; key: string };

function buildIndex(items: ParseItem[]): Candidate[] {
  return items.flatMap((item) =>
    [item.name, ...item.aliases].map((n) => ({ id: item.id, key: stem(n) })),
  );
}

export function matchItem(text: string, items: ParseItem[], index = buildIndex(items)) {
  const key = stem(text);
  let best: { id: string; s: number } | null = null;
  for (const c of index) {
    const s = score(key, c.key);
    if (s > (best?.s ?? 0)) best = { id: c.id, s };
  }
  if (!best || best.s < 0.6) return { itemId: null, match: "none" as const };
  return { itemId: best.id, match: best.s >= 0.99 ? ("exact" as const) : ("close" as const) };
}

/** Splits "Onion 10, Potato 5" but keeps "1,5 kg". */
function splitLines(text: string) {
  return text
    .split(/\r?\n|;|,(?!\d)/)
    .map((l) => l.trim())
    .filter(Boolean);
}

function stripListMarker(line: string) {
  return line.replace(/^\s*(?:\d+\s*[.)]\s+|[-*•·>]+\s*|\[\d{1,2}[:.]\d{2}.*?\]\s*[^:]+:\s*)/, "");
}

export function parseOrderText(text: string, items: ParseItem[]): ParseResult {
  const index = buildIndex(items);
  const lines: ParsedLine[] = [];
  const other: string[] = [];

  for (const raw of splitLines(text)) {
    const line = stripListMarker(raw);
    const m = QTY_RE.exec(` ${line}`);
    let qty: number | null = null;
    let name = line;
    if (m) {
      const value = toNumber(m[1]);
      const unit = m[2] ? UNIT_WORDS[m[2].toLowerCase()] : undefined;
      if (Number.isFinite(value)) qty = Math.round(value * (unit?.factor ?? 1) * 1000) / 1000;
      name = ` ${line}`.replace(m[0], " ");
    }
    name = name.replace(/\b(x|nos?|qty)\b/gi, " ");
    const clean = normalizeName(name);

    if (!clean || !/\p{L}{2,}/u.test(clean)) continue;
    const { itemId, match } = matchItem(clean, items, index);
    if (!itemId && qty === null) {
      other.push(raw);
      continue;
    }
    const item = items.find((i) => i.id === itemId);
    if (item && qty !== null && !item.allowDecimal) qty = Math.round(qty);
    lines.push({ raw, text: clean, qty, itemId, match });
  }
  return { lines, other };
}
