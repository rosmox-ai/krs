import { Badge } from "@/components/ui/badge";

import type { OrderStatus } from "../schema";
import { orderStatusLabel, orderStatusTone } from "../status";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={orderStatusTone[status]}>{orderStatusLabel[status]}</Badge>;
}
