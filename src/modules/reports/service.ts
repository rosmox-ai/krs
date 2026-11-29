import "server-only";

import { addDays, daysBetween, type IsoDate } from "@/lib/dates";
import { customerRepository, locationRepository } from "@/modules/customers/repository";
import { invoiceRepository } from "@/modules/invoices/repository";
import { paymentRepository } from "@/modules/payments/repository";
import type { PaymentMode } from "@/modules/payments/schema";

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Sales (issued invoices) and money received between two dates, inclusive. */
export async function getSalesReport(from: IsoDate, to: IsoDate) {
  const [invoices, payments, customers, locations] = await Promise.all([
    invoiceRepository.findMany({ orderBy: [{ field: "date" }, { field: "number" }] }),
    paymentRepository.findMany({ orderBy: { field: "date" } }),
    customerRepository.findMany(),
    locationRepository.findMany(),
  ]);
  const customerName = new Map(customers.map((c) => [c.id, c.name]));
  const locationName = new Map(locations.map((l) => [l.id, l.name]));
  const inRange = (d: IsoDate) => d >= from && d <= to;
  const issued = invoices.filter((i) => i.status === "issued" && inRange(i.date));
  const received = payments.filter((p) => inRange(p.date));

  // Every day in the range, so quiet days show as empty bars.
  const span = Math.min(daysBetween(from, to), 366);
  const byDay = Array.from({ length: span + 1 }, (_, n) => ({ date: addDays(from, n), total: 0, invoices: 0 }));
  const dayIndex = new Map(byDay.map((d, n) => [d.date, n]));

  const byCustomer = new Map<string, { customerId: string; name: string; invoices: number; total: number; locations: Set<string> }>();
  const byItem = new Map<string, { itemId: string; name: string; unit: string; qty: number; amount: number }>();

  for (const inv of issued) {
    const day = byDay[dayIndex.get(inv.date) ?? -1];
    if (day) {
      day.total = round2(day.total + inv.total);
      day.invoices += 1;
    }
    const c = byCustomer.get(inv.customerId) ?? {
      customerId: inv.customerId,
      name: customerName.get(inv.customerId) ?? "Unknown",
      invoices: 0,
      total: 0,
      locations: new Set<string>(),
    };
    c.invoices += 1;
    c.total = round2(c.total + inv.total);
    c.locations.add(locationName.get(inv.locationId) ?? "");
    byCustomer.set(inv.customerId, c);

    for (const l of inv.lines) {
      const it = byItem.get(l.itemId) ?? { itemId: l.itemId, name: l.name, unit: l.unit, qty: 0, amount: 0 };
      it.qty = Math.round((it.qty + l.qty) * 1000) / 1000;
      it.amount = round2(it.amount + l.amount);
      byItem.set(l.itemId, it);
    }
  }

  const byMode = new Map<PaymentMode, number>();
  for (const p of received) byMode.set(p.mode, round2((byMode.get(p.mode) ?? 0) + p.amount));

  const sales = round2(issued.reduce((s, i) => s + i.total, 0));
  return {
    from,
    to,
    sales,
    invoiceCount: issued.length,
    discount: round2(issued.reduce((s, i) => s + i.discount, 0)),
    cashSales: round2(issued.filter((i) => i.paymentType === "cash").reduce((s, i) => s + i.total, 0)),
    received: round2(received.reduce((s, p) => s + p.amount, 0)),
    byDay,
    byCustomer: [...byCustomer.values()]
      .map((c) => ({ ...c, locations: [...c.locations].filter(Boolean) }))
      .sort((a, b) => b.total - a.total),
    byItem: [...byItem.values()].sort((a, b) => b.amount - a.amount),
    byMode: [...byMode.entries()].map(([mode, amount]) => ({ mode, amount })).sort((a, b) => b.amount - a.amount),
    invoices: issued.map((i) => ({
      id: i.id,
      number: i.number,
      date: i.date,
      customer: customerName.get(i.customerId) ?? "",
      location: locationName.get(i.locationId) ?? "",
      paymentType: i.paymentType,
      total: i.total,
    })),
  };
}

export type SalesReport = Awaited<ReturnType<typeof getSalesReport>>;

/** Rows for a CSV download. */
export function toCsv(rows: (string | number)[][]) {
  return rows
    .map((r) => r.map((v) => (typeof v === "number" ? String(v) : `"${v.replace(/"/g, '""')}"`)).join(","))
    .join("\r\n");
}
