import { Badge } from "@/components/ui/badge";

import type { PriceListStatus } from "../rules";
import { priceListStatusLabel, priceListStatusTone } from "../status";

export function PriceListStatusBadge({
  status,
  daysLeft,
}: {
  status: PriceListStatus;
  daysLeft?: number | null;
}) {
  const label =
    status === "expiring" && daysLeft != null
      ? daysLeft === 0
        ? "Ends today"
        : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`
      : priceListStatusLabel[status];
  return <Badge tone={priceListStatusTone[status]}>{label}</Badge>;
}
