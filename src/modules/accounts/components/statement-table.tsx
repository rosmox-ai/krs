import Link from "next/link";

import { formatDate, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { LedgerRow } from "../rules";

/** Account statement: date, what, bill amount, paid, running balance. */
export function StatementTable({
  rows,
  invoiceHref,
}: {
  rows: LedgerRow[];
  invoiceHref: (invoiceId: string) => string;
}) {
  if (rows.length === 0)
    return (
      <p className="py-6 text-center text-sm text-muted">
        No bills or payments yet.
      </p>
    );
  return (
    <>
      {/* Phones: one line per entry, newest first. */}
      <ul className="-mx-4 divide-y divide-border sm:hidden print:hidden">
        {[...rows].reverse().map((r, i) => (
          <li
            key={`${r.kind}-${r.refId ?? i}`}
            className="flex items-start gap-3 px-4 py-2.5 text-sm"
          >
            <div className="min-w-0 flex-1">
              {r.kind === "invoice" && r.refId ? (
                <Link
                  href={invoiceHref(r.refId)}
                  className="font-medium hover:text-brand"
                >
                  {r.label}
                </Link>
              ) : (
                <div className="font-medium">{r.label}</div>
              )}
              <div className="text-xs text-muted">{formatDate(r.date)}</div>
            </div>
            <div className="tabular text-right">
              <div
                className={cn("font-semibold", r.credit ? "text-success" : "")}
              >
                {r.credit
                  ? `− ${formatMoney(r.credit)}`
                  : `+ ${formatMoney(r.debit)}`}
              </div>
              <div className="text-xs text-muted">
                Balance {formatMoney(r.balance)}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto sm:block print:block">
        <table className="tabular w-full border-collapse text-sm print:text-xs">
          <thead>
            <tr className="border-b border-border text-left text-xs tracking-wide text-muted uppercase print:border-black print:text-black">
              <th className="px-2 py-2 font-medium">Date</th>
              <th className="px-2 py-2 font-medium">Details</th>
              <th className="px-2 py-2 text-right font-medium">Bill</th>
              <th className="px-2 py-2 text-right font-medium">Paid</th>
              <th className="px-2 py-2 text-right font-medium">Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={`${r.kind}-${r.refId ?? i}`}
                className="border-b border-border/70 print:border-black/30"
              >
                <td className="px-2 py-2 whitespace-nowrap">
                  {formatDate(r.date)}
                </td>
                <td className="px-2 py-2">
                  {r.kind === "invoice" && r.refId ? (
                    <Link
                      href={invoiceHref(r.refId)}
                      className="font-medium hover:text-brand print:font-normal"
                    >
                      {r.label}
                    </Link>
                  ) : (
                    r.label
                  )}
                </td>
                <td className="px-2 py-2 text-right">
                  {r.debit ? formatMoney(r.debit) : ""}
                </td>
                <td className="px-2 py-2 text-right text-success print:text-black">
                  {r.credit ? formatMoney(r.credit) : ""}
                </td>
                <td
                  className={cn(
                    "px-2 py-2 text-right font-medium",
                    r.balance > 0 ? "text-foreground" : "text-success",
                  )}
                >
                  {formatMoney(r.balance)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
