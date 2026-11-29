import type { OrderStatus } from "./schema";

export const orderStatusLabel: Record<OrderStatus, string> = {
  placed: "New",
  confirmed: "Confirmed",
  packed: "Packed",
  dispatched: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const orderStatusTone: Record<
  OrderStatus,
  "info" | "brand" | "warning" | "accent" | "success" | "muted"
> = {
  placed: "info",
  confirmed: "brand",
  packed: "warning",
  dispatched: "accent",
  delivered: "success",
  cancelled: "muted",
};

/** Statuses an order can move to next. */
export const nextOrderStatuses: Record<OrderStatus, OrderStatus[]> = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["packed", "cancelled"],
  packed: ["dispatched", "cancelled"],
  dispatched: ["delivered"],
  delivered: [],
  cancelled: [],
};

/** Orders still in progress (counted on the daily sheet). */
export const openOrderStatuses: OrderStatus[] = ["placed", "confirmed", "packed", "dispatched"];
