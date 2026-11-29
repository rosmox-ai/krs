import "server-only";

import { counterKey, nextSequence } from "@/lib/db/counters";
import { financialYear, type IsoDate } from "@/lib/dates";
import { RuleError } from "@/lib/forms";
import { businessRepository } from "@/modules/business/repository";
import { getCatalog } from "@/modules/catalog/queries";
import { customerRepository, locationRepository } from "@/modules/customers/repository";
import { orderRepository } from "@/modules/orders/repository";
import { mergeLines } from "@/modules/orders/rules";
import { paymentRepository } from "@/modules/payments/repository";
import { resolveRate } from "@/modules/pricing/rules";
import { getPriceListFor } from "@/modules/pricing/service";

import { invoiceRepository } from "./repository";
import { invoiceTotals, invoiceNumber, lineAmount } from "./rules";
import type { Invoice, InvoiceInput } from "./schema";

/** Orders of one location for one day that are not billed yet. */
export async function getBillableOrders(locationId: string, deliveryDate: IsoDate) {
  const orders = await orderRepository.listByDeliveryDate(deliveryDate);
  return orders.filter((o) => o.locationId === locationId && o.status !== "cancelled" && !o.invoiceId);
}

/** Lines for a new invoice: ordered quantities at the rates for the delivery day. */
export async function draftInvoiceLines(customerId: string, orderLines: { itemId: string; qty: number }[], deliveryDate: IsoDate) {
  const [{ items }, list] = await Promise.all([getCatalog(), getPriceListFor(customerId, deliveryDate)]);
  const itemById = new Map(items.map((i) => [i.id, i]));
  return mergeLines(orderLines).flatMap((l) => {
    const item = itemById.get(l.itemId);
    return item ? [{ itemId: l.itemId, qty: l.qty, rate: resolveRate(item, list).rate }] : [];
  });
}

async function buildInvoice(input: InvoiceInput, existing?: Invoice) {
  const [customer, location, { items }] = await Promise.all([
    customerRepository.findById(input.customerId),
    locationRepository.findById(input.locationId),
    getCatalog(),
  ]);
  if (!customer) throw new RuleError("Pick a customer", "customerId");
  if (!location || location.customerId !== customer.id) throw new RuleError("Pick one of this customer's locations", "locationId");

  // Orders must be this location's, and not billed by another invoice.
  for (const id of input.orderIds) {
    const order = await orderRepository.findById(id);
    if (!order || order.locationId !== location.id) throw new RuleError("An order on this invoice belongs to another location");
    if (order.invoiceId && order.invoiceId !== existing?.id) throw new RuleError(`${order.number} is already billed`);
  }

  const itemById = new Map(items.map((i) => [i.id, i]));
  // Quantity 0 means not delivered: the line is left off the invoice.
  const lines = input.lines
    .filter((l) => l.qty > 0)
    .map((l) => {
      const item = itemById.get(l.itemId);
      if (!item) throw new RuleError("An item on this invoice no longer exists", "lines");
      if (!item.allowDecimal && !Number.isInteger(l.qty)) {
        throw new RuleError(`${item.name} is sold per ${item.unitSymbol}: use whole numbers`, "lines");
      }
      return { itemId: item.id, name: item.name, unit: item.unitSymbol, qty: l.qty, rate: l.rate, amount: lineAmount(l.qty, l.rate) };
    });
  if (lines.length === 0) throw new RuleError("Add at least one delivered item", "lines");

  const totals = invoiceTotals(lines, input.discount);
  if (input.discount > totals.subtotal) throw new RuleError("Discount is more than the bill", "discount");
  return { customer, lines, totals };
}

async function linkOrders(invoiceId: string, orderIds: string[], previous: string[] = []) {
  for (const id of previous.filter((o) => !orderIds.includes(o))) {
    await orderRepository.update(id, { invoiceId: null });
  }
  for (const id of orderIds) await orderRepository.update(id, { invoiceId });
}

/** Keep the "paid now" payment of a cash invoice in step with the invoice. */
async function syncPaidNow(invoice: Invoice, input: InvoiceInput) {
  const wantPaid = input.paymentType === "cash" && input.paidNow;
  if (wantPaid && invoice.paymentId) {
    await paymentRepository.update(invoice.paymentId, { amount: invoice.total, date: invoice.date, mode: input.paymentMode });
    return invoice;
  }
  if (wantPaid) {
    const payment = await paymentRepository.create({
      customerId: invoice.customerId,
      date: invoice.date,
      amount: invoice.total,
      mode: input.paymentMode,
      reference: invoice.number,
      notes: "Paid with the invoice",
      invoiceId: invoice.id,
    });
    return invoiceRepository.update(invoice.id, { paymentId: payment.id });
  }
  if (invoice.paymentId) {
    await paymentRepository.delete(invoice.paymentId);
    return invoiceRepository.update(invoice.id, { paymentId: null });
  }
  return invoice;
}

export async function createInvoice(input: InvoiceInput) {
  const { lines, totals } = await buildInvoice(input);
  const business = await businessRepository.get();
  const fy = financialYear(input.date, business.fyStartMonth);
  const seq = await nextSequence(counterKey.invoice(fy));

  const invoice = await invoiceRepository.create({
    number: invoiceNumber(business.invoicePrefix, fy, seq),
    financialYear: fy,
    date: input.date,
    deliveryDate: input.deliveryDate,
    customerId: input.customerId,
    locationId: input.locationId,
    orderIds: input.orderIds,
    paymentType: input.paymentType,
    lines,
    ...totals,
    paymentId: null,
    status: "issued",
    notes: input.notes,
  });
  await linkOrders(invoice.id, input.orderIds);
  return syncPaidNow(invoice, input);
}

export async function updateInvoice(id: string, input: InvoiceInput) {
  const existing = await invoiceRepository.findById(id);
  if (!existing || existing.status !== "issued") throw new RuleError("Only issued invoices can be changed");
  const { lines, totals } = await buildInvoice({ ...input, customerId: existing.customerId }, existing);
  const invoice = await invoiceRepository.update(id, {
    date: input.date,
    locationId: input.locationId,
    paymentType: input.paymentType,
    lines,
    ...totals,
    notes: input.notes,
  });
  await linkOrders(id, existing.orderIds, existing.orderIds);
  return syncPaidNow(invoice, input);
}

/** Cancelled invoices keep their number; their orders can be billed again. */
export async function cancelInvoice(id: string) {
  const invoice = await invoiceRepository.findById(id);
  if (!invoice || invoice.status !== "issued") throw new RuleError("This invoice is already cancelled");
  for (const orderId of invoice.orderIds) await orderRepository.update(orderId, { invoiceId: null });
  if (invoice.paymentId) await paymentRepository.delete(invoice.paymentId);
  return invoiceRepository.update(id, { status: "cancelled", paymentId: null });
}
