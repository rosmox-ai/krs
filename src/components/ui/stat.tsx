import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const tones = {
  brand: "bg-brand-soft text-brand",
  info: "bg-info-soft text-info",
  warning: "bg-warning-soft text-warning",
  accent: "bg-accent-soft text-accent",
  success: "bg-success-soft text-success",
} as const;

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "brand",
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: keyof typeof tones;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted">{label}</span>
        <span className={cn("flex size-8 items-center justify-center rounded-lg", tones[tone])}>
          <Icon className="size-4" />
        </span>
      </div>
      <div className="tabular mt-2 text-2xl font-semibold tracking-tight">{value}</div>
      {hint ? <div className="mt-0.5 truncate text-xs text-muted">{hint}</div> : null}
    </>
  );
  const className =
    "block rounded-lg border border-border bg-surface p-4 shadow-xs transition-colors";
  return href ? (
    <Link href={href} className={cn(className, "hover:border-brand/40")}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
