import "server-only";

import { counterKey, peekSequence, setSequence } from "@/lib/db/counters";
import { financialYear, todayIso } from "@/lib/dates";
import { RuleError } from "@/lib/forms";
import { invoiceRepository } from "@/modules/invoices/repository";

import { businessRepository } from "./repository";
import type { BusinessInput } from "./schema";

/** The invoice number that will be used next in this financial year. */
export async function getNextInvoiceNumber() {
  const business = await businessRepository.get();
  const fy = financialYear(todayIso(business.timezone), business.fyStartMonth);
  return { fy, next: (await peekSequence(counterKey.invoice(fy))) + 1 };
}

export async function updateBusiness({ nextInvoiceNumber, ...input }: BusinessInput) {
  const business = await businessRepository.get();
  const { fy, next } = await getNextInvoiceNumber();
  if (nextInvoiceNumber !== next) {
    // Never reuse a number that is already on an invoice.
    const used = (await invoiceRepository.findMany({ where: { financialYear: fy } })).map((i) =>
      Number(i.number.split("/").pop()),
    );
    const highest = Math.max(0, ...used);
    if (nextInvoiceNumber <= highest) {
      throw new RuleError(`Invoice ${highest} is already used. Pick a number above it.`, "nextInvoiceNumber");
    }
    await setSequence(counterKey.invoice(fy), nextInvoiceNumber - 1);
  }
  return businessRepository.update(business.id, input);
}
