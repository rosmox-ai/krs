import { formatDate } from "@/lib/format";

/**
 * Print-only rate sheet for a customer, like the one the business hands
 * out on paper. Hidden on screen; shown when the page is printed.
 */
export function PrintablePriceList({
  business,
  customerName,
  validFrom,
  validTo,
  rows,
}: {
  business: { name: string; legalName: string; address: string; phones: string[]; email: string };
  customerName: string;
  validFrom: string | null;
  validTo: string | null;
  rows: { name: string; unit: string; rate: number }[];
}) {
  return (
    <div className="hidden text-black print:block">
      <style>{`@media print { @page { size: A4 portrait; margin: 12mm; } }`}</style>
      <header className="mb-3 text-center">
        <div className="text-lg font-bold uppercase">{business.legalName || business.name}</div>
        <div className="text-xs">{business.address}</div>
        <div className="text-xs">
          Phone: {business.phones.join(", ")}
          {business.email ? ` · ${business.email}` : ""}
        </div>
        <div className="mt-2 text-base font-semibold uppercase">{customerName}</div>
        <div className="text-sm font-semibold">
          {validFrom ? `Date: ${formatDate(validFrom)}${validTo ? ` to ${formatDate(validTo)}` : " onwards"}` : `Rates as on ${formatDate(new Date().toISOString())}`}
        </div>
      </header>
      <table className="tabular mx-auto w-[85%] border-collapse text-[11px]">
        <thead>
          <tr>
            <th className="border border-black px-1.5 py-0.5 text-left">Sl.No</th>
            <th className="border border-black px-1.5 py-0.5 text-left">Particulars</th>
            <th className="border border-black px-1.5 py-0.5">Qty</th>
            <th className="border border-black px-1.5 py-0.5 text-right">Rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.name} className="break-inside-avoid">
              <td className="border border-black px-1.5 py-0.5">{i + 1}</td>
              <td className="border border-black px-1.5 py-0.5">{r.name}</td>
              <td className="border border-black px-1.5 py-0.5 text-center">1 {r.unit}</td>
              <td className="border border-black px-1.5 py-0.5 text-right">{r.rate % 1 ? r.rate.toFixed(2) : r.rate}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
