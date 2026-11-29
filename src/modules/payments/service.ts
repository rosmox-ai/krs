import "server-only";

import { RuleError } from "@/lib/forms";
import { customerRepository } from "@/modules/customers/repository";

import { paymentRepository } from "./repository";
import type { PaymentInput } from "./schema";

export async function recordPayment(input: PaymentInput) {
  const customer = await customerRepository.findById(input.customerId);
  if (!customer) throw new RuleError("Pick a customer", "customerId");
  return paymentRepository.create({ ...input, invoiceId: null });
}

export async function deletePayment(id: string) {
  const payment = await paymentRepository.findById(id);
  if (!payment) return;
  if (payment.invoiceId) {
    throw new RuleError("This payment was taken with a cash invoice. Change it on the invoice.");
  }
  await paymentRepository.delete(id);
}
