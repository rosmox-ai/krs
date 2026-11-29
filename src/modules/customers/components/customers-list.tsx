"use client";

import { Building2, ChevronRight, MapPin } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/page";
import { SearchInput } from "@/components/ui/search-input";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { customerPricingLabel, customerPricingTone } from "@/modules/pricing/status";

import type { CustomerSummary } from "../queries";

const filters = [
  { id: "active", label: "Active" },
  { id: "credit", label: "Credit" },
  { id: "cash", label: "Cash" },
  { id: "hidden", label: "Hidden" },
] as const;
type Filter = (typeof filters)[number]["id"];

export function CustomersList({ customers }: { customers: CustomerSummary[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("active");

  const counts = useMemo(
    () => ({
      active: customers.filter((c) => c.active).length,
      credit: customers.filter((c) => c.active && c.billingType === "credit").length,
      cash: customers.filter((c) => c.active && c.billingType === "cash").length,
      hidden: customers.filter((c) => !c.active).length,
    }),
    [customers],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      const inFilter =
        filter === "hidden" ? !c.active : c.active && (filter === "active" || c.billingType === filter);
      if (!inFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.locationNames.some((l) => l.toLowerCase().includes(q))
      );
    });
  }, [customers, query, filter]);

  return (
    <>
      <SearchInput
        value={query}
        onValueChange={setQuery}
        placeholder="Search by name, location or phone"
        className="mb-3 sm:max-w-sm"
      />
      <div className="-mx-4 mb-4 flex gap-2 no-scrollbar overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {filters
          .filter((f) => f.id !== "hidden" || counts.hidden > 0)
          .map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium",
                filter === f.id
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-border bg-surface hover:bg-surface-muted",
              )}
            >
              {f.label}
              <span className={cn("tabular text-xs", filter === f.id ? "opacity-80" : "text-muted")}>
                {counts[f.id]}
              </span>
            </button>
          ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={Building2} title="No customers found" description="Try another name or filter." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {visible.map((c) => (
            <li key={c.id} className="min-w-0">
              <Link
                href={`/admin/customers/${c.id}`}
                className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-surface p-4 shadow-xs hover:border-brand/40"
              >
                <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-strong">
                  {c.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{c.name}</div>
                  <div className="mt-0.5 flex items-center gap-1 truncate text-sm text-muted">
                    <MapPin className="size-3.5 shrink-0" />
                    <span className="truncate">
                      {c.locationNames.length
                        ? `${c.locationNames.length} · ${c.locationNames.join(", ")}`
                        : "No locations"}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone={c.billingType === "credit" ? "accent" : "muted"}>
                      {c.billingType === "credit" ? "Credit" : "Cash"}
                    </Badge>
                    <Badge tone={customerPricingTone[c.pricing.status]}>
                      {customerPricingLabel[c.pricing.status]}
                      {c.pricing.status === "expiring" && c.pricing.validTo
                        ? ` · ${formatDate(c.pricing.validTo)}`
                        : ""}
                    </Badge>
                  </div>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
