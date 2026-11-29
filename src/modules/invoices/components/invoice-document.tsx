import { formatDate, formatMoney, formatQty } from "@/lib/format";
import { paymentModeLabel } from "@/modules/payments/schema";

import type { InvoiceDocument as Doc } from "../queries";
import { rupeesInWords } from "../rules";

/** The printable invoice (A4), laid out like the business's existing bills. */
export function InvoiceDocument({ doc }: { doc: Doc }) {
  const { invoice, business, customer, location, payment } = doc;
  const cancelled = invoice.status === "cancelled";

  return (
    <article className="relative mx-auto max-w-3xl rounded-lg border border-border bg-white p-5 text-[13px] text-black shadow-xs sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
      {cancelled ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="-rotate-12 rounded-lg border-4 border-danger/60 px-6 py-2 text-5xl font-bold tracking-widest text-danger/60">
            CANCELLED
          </span>
        </div>
      ) : null}

      <header className="border-b-2 border-black pb-3">
        <h1 className="text-lg font-bold tracking-wide uppercase sm:text-xl">{business.legalName || business.name}</h1>
        <p className="mt-1 whitespace-pre-line">{business.address}</p>
        <p>Phone: {business.phones.join(", ")}</p>
        {business.taxId ? (
          <p>
            {business.taxIdLabel || "Reg. No"}: {business.taxId}
          </p>
        ) : null}
      </header>

      <div className="py-2 text-center">
        <div className="font-bold tracking-widest">INVOICE</div>
        <div className="text-xs font-semibold">{invoice.paymentType === "cash" ? "CASH" : "CREDIT"}</div>
      </div>

      <div className="flex flex-wrap justify-between gap-2 border-y border-black py-2">
        <div>
          <span className="font-semibold">Inv No:</span> {invoice.number}
        </div>
        <div>
          <span className="font-semibold">Inv Date:</span> {formatDate(invoice.date)}
        </div>
      </div>

      <section className="grid gap-x-6 gap-y-0.5 py-3 sm:grid-cols-[6rem_1fr]">
        <span className="font-semibold">Bill To:</span>
        <span>{customer?.name}</span>
        <span className="font-semibold">Deliver To:</span>
        <span>{location?.name}</span>
        {location?.address || customer?.address ? (
          <>
            <span className="font-semibold">Address:</span>
            <span>{location?.address || customer?.address}</span>
          </>
        ) : null}
        {customer?.phone ? (
          <>
            <span className="font-semibold">Phone:</span>
            <span>{customer.phone}</span>
          </>
        ) : null}
        <span className="font-semibold">Delivered:</span>
        <span>
          {formatDate(invoice.deliveryDate)}
          {doc.orders.length ? ` · Order ${doc.orders.map((o) => o.number).join(", ")}` : ""}
        </span>
      </section>

      <table className="w-full border-collapse">
        <thead>
          <tr className="border-y border-black text-left">
            <th className="w-10 py-1.5 pr-2 font-semibold">Sl</th>
            <th className="py-1.5 pr-2 font-semibold">Particulars</th>
            <th className="w-14 py-1.5 pr-2 font-semibold">UOM</th>
            <th className="w-16 py-1.5 pr-2 text-right font-semibold">Qty</th>
            <th className="w-20 py-1.5 pr-2 text-right font-semibold">Rate</th>
            <th className="w-28 py-1.5 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody className="tabular">
          {invoice.lines.map((l, i) => (
            <tr key={l.itemId} className="border-b border-black/15 print:break-inside-avoid">
              <td className="py-1 pr-2">{i + 1}</td>
              <td className="py-1 pr-2">{l.name}</td>
              <td className="py-1 pr-2">{l.unit}</td>
              <td className="py-1 pr-2 text-right">{formatQty(l.qty)}</td>
              <td className="py-1 pr-2 text-right">{l.rate.toFixed(2)}</td>
              <td className="py-1 text-right">{l.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-3 flex flex-col-reverse gap-4 sm:flex-row sm:justify-between print:flex-row">
        <div className="max-w-sm space-y-2">
          <p className="italic">{rupeesInWords(invoice.total)}</p>
          {invoice.notes ? <p className="whitespace-pre-line">Note: {invoice.notes}</p> : null}
          {payment ? (
            <p className="font-semibold">
              Paid {formatMoney(payment.amount)} by {paymentModeLabel[payment.mode]} on {formatDate(payment.date)}
            </p>
          ) : null}
        </div>
        <dl className="tabular w-full space-y-1 sm:w-60 print:w-60">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatMoney(invoice.subtotal)}</dd>
          </div>
          {invoice.discount ? (
            <div className="flex justify-between">
              <dt>Discount</dt>
              <dd>− {formatMoney(invoice.discount)}</dd>
            </div>
          ) : null}
          {invoice.roundOff ? (
            <div className="flex justify-between">
              <dt>Round off</dt>
              <dd>{formatMoney(invoice.roundOff)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between border-y-2 border-black py-1 text-base font-bold">
            <dt>Total</dt>
            <dd>{formatMoney(invoice.total)}</dd>
          </div>
        </dl>
      </div>

      <footer className="mt-10 flex items-end justify-between gap-4 text-xs">
        <p className="max-w-sm whitespace-pre-line">{business.invoiceFooter || "Thank you for your business."}</p>
        <p className="text-right">
          For {business.legalName || business.name}
          <br />
          <br />
          Authorised signatory
        </p>
      </footer>
    </article>
  );
}
