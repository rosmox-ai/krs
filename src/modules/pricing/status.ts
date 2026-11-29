import type { BadgeTone } from "@/components/ui/badge";

import type { CustomerPricing, PriceListStatus } from "./rules";

export const priceListStatusLabel: Record<PriceListStatus, string> = {
  upcoming: "Starts later",
  active: "Active",
  expiring: "Expiring soon",
  expired: "Expired",
};

export const priceListStatusTone: Record<PriceListStatus, BadgeTone> = {
  upcoming: "info",
  active: "success",
  expiring: "warning",
  expired: "danger",
};

export const customerPricingLabel: Record<CustomerPricing["status"], string> = {
  ...priceListStatusLabel,
  none: "Default rates",
};

export const customerPricingTone: Record<CustomerPricing["status"], BadgeTone> = {
  ...priceListStatusTone,
  none: "muted",
};
