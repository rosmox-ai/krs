"use client";

import { MessageCircle, Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CancelOrderButton } from "@/modules/orders/components/cancel-order-button";

import { cancelInvoiceAction } from "../actions";

export function PrintButton({ label = "Print / PDF" }: { label?: string }) {
  return (
    <Button type="button" variant="secondary" onClick={() => window.print()}>
      <Printer /> {label}
    </Button>
  );
}

/** Opens WhatsApp with a short bill summary for the customer's number. */
export function WhatsAppButton({ phone, text }: { phone: string; text: string }) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const href = `https://wa.me/91${digits.slice(-10)}?text=${encodeURIComponent(text)}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-muted"
    >
      <MessageCircle className="size-4" /> Send on WhatsApp
    </a>
  );
}

export function CancelInvoiceButton({ invoiceId }: { invoiceId: string }) {
  return <CancelOrderButton label="Cancel invoice" action={cancelInvoiceAction.bind(null, invoiceId)} />;
}
