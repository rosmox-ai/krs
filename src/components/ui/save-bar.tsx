"use client";

import { LoaderCircle, Save, Undo2 } from "lucide-react";

import { cn } from "@/lib/utils";

import { Button } from "./button";

/**
 * Sticky bar for screens with many inline edits (rate grids). Sits above
 * the mobile tab bar and at the bottom of the screen on desktop.
 */
export function SaveBar({
  changes,
  saving,
  onSave,
  onReset,
  message,
}: {
  changes: number;
  saving: boolean;
  onSave: () => void;
  onReset: () => void;
  message?: string;
}) {
  const visible = changes > 0 || saving || Boolean(message);
  return (
    <div
      className={cn(
        "no-print fixed inset-x-0 bottom-16 z-20 px-4 transition-all lg:bottom-4 lg:left-64",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-xl border border-border bg-foreground px-4 py-3 text-background shadow-lg">
        <span className="min-w-0 flex-1 truncate text-sm">
          {changes > 0
            ? `${changes} unsaved change${changes === 1 ? "" : "s"}`
            : (message ?? "Saved")}
        </span>
        {changes > 0 ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              disabled={saving}
              className="text-background hover:bg-white/10"
            >
              <Undo2 /> Undo
            </Button>
            <Button type="button" size="sm" onClick={onSave} disabled={saving}>
              {saving ? <LoaderCircle className="animate-spin" /> : <Save />} Save
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
