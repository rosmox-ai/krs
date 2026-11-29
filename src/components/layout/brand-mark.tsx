import { Leaf } from "lucide-react";

import { cn } from "@/lib/utils";

export function BrandMark({
  name,
  tagline,
  className,
}: {
  name: string;
  tagline?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground">
        <Leaf className="size-5" />
      </div>
      <div className="min-w-0 leading-tight">
        <div className="truncate font-semibold text-foreground">{name}</div>
        {tagline ? <div className="truncate text-xs text-muted">{tagline}</div> : null}
      </div>
    </div>
  );
}
