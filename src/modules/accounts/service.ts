import "server-only";

import { formatDate } from "@/lib/format";
import { customerRepository } from "@/modules/customers/repository";
import type { Customer } from "@/modules/customers/schema";
import { invoiceRepository } from "@/modules/invoices/repository";
import type { Invoice } from "@/modules/invoices/schema";
import { paymentRepository } from "@/modules/payments/repository";
import { paymentModeLabel, type Payment } from "@/modules/payments/schema";

import { balanceOf, runningLedger, type LedgerEntry } from "./rules";

function entriesFor(customer: Customer, invoices: Invoice[], payments: Payment[]): LedgerEntry[] {
  const entries: LedgerEntry[] = [];
  if (customer.openingBalance) {
    entries.push({
      date: customer.createdAt.slice(0, 10),
      kind: "opening",
      refId: null,
      label: "Opening balance",
      debit: Math.max(0, customer.openingBalance),
      credit: Math.max(0, -customer.openingBalance),
    });
  }
  for (const inv of invoices) {
    if (inv.customerId !== customer.id || inv.status !== "issued") continue;
    entries.push({ date: inv.date, kind: "invoice", refId: inv.id, label: `Invoice ${inv.number}`, debit: inv.total, credit: 0 });
  }
  for (const p of payments) {
    if (p.customerId !== customer.id) continue;
    entries.push({
      date: p.date,
      kind: "payment",
      refId: p.id,
      label: `Payment · ${paymentModeLabel[p.mode]}${p.reference ? ` · ${p.reference}` : ""}`,
      debit: 0,
      credit: p.amount,
    });
  }
  return entries;
}

/** Statement with running balance, newest last (like a passbook). */
export async function getStatement(customerId: string) {
  const [customer, invoices, payments] = await Promise.all([
    customerRepository.findById(customerId),
    invoiceRepository.listByCustomer(customerId),
    paymentRepository.listByCustomer(customerId),
  ]);
  if (!customer) return null;
  const rows = runningLedger(entriesFor(customer, invoices, payments));
  return { customer, rows, balance: rows.at(-1)?.balance ?? 0 };
}

export type CustomerBalance = {
  customerId: string;
  name: string;
  billingType: Customer["billingType"];
  active: boolean;
  balance: number;
  lastPayment: string | null;
};

/** What every customer owes, largest first. */
export async function listBalances(): Promise<CustomerBalance[]> {
  const [customers, invoices, payments] = await Promise.all([
    customerRepository.findMany(),
    invoiceRepository.findMany(),
    paymentRepository.findMany({ orderBy: { field: "date", direction: "desc" } }),
  ]);
  return customers
    .map((c) => {
      const last = payments.find((p) => p.customerId === c.id);
      return {
        customerId: c.id,
        name: c.name,
        billingType: c.billingType,
        active: c.active,
        balance: balanceOf(entriesFor(c, invoices, payments)),
        lastPayment: last ? `${formatDate(last.date)}` : null,
      };
    })
    .sort((a, b) => b.balance - a.balance);
}

export async function getBalance(customerId: string) {
  return (await getStatement(customerId))?.balance ?? 0;
}
