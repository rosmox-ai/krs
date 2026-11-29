"use client";

import { useCallback, useMemo, useState } from "react";

/**
 * Local draft for a grid of inline edits (key → text value). Tracks which
 * keys differ from the saved values so a SaveBar can show the count.
 */
export function useDraftValues(saved: Record<string, string>) {
  const [base, setBase] = useState(saved);
  const [draft, setDraft] = useState(saved);

  // When the server sends new saved values (after a save), start from them.
  const [lastSaved, setLastSaved] = useState(saved);
  if (saved !== lastSaved) {
    setLastSaved(saved);
    setBase(saved);
    setDraft(saved);
  }

  const changedKeys = useMemo(
    () =>
      Object.keys({ ...base, ...draft }).filter(
        (k) => (draft[k] ?? "").trim() !== (base[k] ?? "").trim(),
      ),
    [base, draft],
  );

  const set = useCallback((key: string, value: string) => {
    setDraft((d) => ({ ...d, [key]: value }));
  }, []);

  const setMany = useCallback((values: Record<string, string>) => {
    setDraft((d) => ({ ...d, ...values }));
  }, []);

  return {
    values: draft,
    set,
    setMany,
    changedKeys,
    isChanged: (key: string) => (draft[key] ?? "").trim() !== (base[key] ?? "").trim(),
    reset: () => setDraft(base),
    /** Mark the current draft as saved. */
    commit: () => setBase(draft),
  };
}

/** "12.5" → 12.5; blank → null; anything else → NaN. */
export function parseRate(text: string): number | null {
  const t = text.trim().replace(/,/g, "");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : Number.NaN;
}
