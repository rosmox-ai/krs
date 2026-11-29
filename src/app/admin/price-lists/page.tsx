import { AlertTriangle, ChevronRight, Plus, Tags } from "lucide-react";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { PriceListStatusBadge } from "@/modules/pricing/components/price-list-status-badge";
import { listPriceListSummaries, type PriceListSummary } from "@/modules/pricing/queries";

export const metadata = { title: "Price lists" };

const filters = {
  all: { label: "All", test: () => true },
  attention: { label: "Needs renewal", test: (p: PriceListSummary) => p.needsAttention },
  active: { label: "In use", test: (p: PriceListSummary) => p.status === "active" || p.status === "expiring" },
  upcoming: { label: "Starts later", test: (p: PriceListSummary) => p.status === "upcoming" },
  expired: { label: "Expired", test: (p: PriceListSummary) => p.status === "expired" },
} as const;
type FilterId = keyof typeof filters;

const order = { expiring: 1, active: 2, upcoming: 3, expired: 4 } as const;

export default async function PriceListsPage({ searchParams }: PageProps<"/admin/price-lists">) {
  await requireManager();
  const { show } = await searchParams;
  const filter: FilterId = typeof show === "string" && show in filters ? (show as FilterId) : "all";
  const lists = await listPriceListSummaries(todayIso());

  const visible = lists
    .filter(filters[filter].test)
    .sort(
      (a, b) =>
        Number(b.needsAttention) - Number(a.needsAttention) ||
        order[a.status] - order[b.status] ||
        a.customerName.localeCompare(b.customerName),
    );

  return (
    <>
      <PageHeader
        title="Price lists"
        description="Rates agreed with each customer, valid between two dates."
        actions={
          <ButtonLink href="/admin/price-lists/new">
            <Plus /> New price list
          </ButtonLink>
        }
      />

      <FilterTabs
        value={filter}
        hrefFor={(v) => (v === "all" ? "/admin/price-lists" : `/admin/price-lists?show=${v}`)}
        options={(Object.keys(filters) as FilterId[]).map((id) => ({
          value: id,
          label: filters[id].label,
          count: lists.filter(filters[id].test).length,
        }))}
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={Tags}
          title={filter === "attention" ? "Nothing to renew" : "No price lists here"}
          description={
            filter === "attention"
              ? "Every customer's rates are up to date."
              : "Create a price list to give a customer agreed rates for a period."
          }
        />
      ) : (
        <ul className="space-y-2">
          {visible.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/price-lists/${p.id}`}
                className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-surface p-4 shadow-xs hover:border-brand/40"
              >
                <div
                  className={
                    p.needsAttention
                      ? "flex size-10 shrink-0 items-center justify-center rounded-full bg-warning-soft text-warning"
                      : "flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"
                  }
                >
                  {p.needsAttention ? <AlertTriangle className="size-[18px]" /> : <Tags className="size-[18px]" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{p.customerName}</div>
                  <div className="truncate text-sm text-muted">
                    {p.name} · {formatDate(p.validFrom)} – {p.validTo ? formatDate(p.validTo) : "no end"} ·{" "}
                    {p.itemCount} items
                  </div>
                </div>
                <PriceListStatusBadge status={p.status} daysLeft={p.daysLeft} />
                <ChevronRight className="hidden size-4 shrink-0 text-muted sm:block" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
