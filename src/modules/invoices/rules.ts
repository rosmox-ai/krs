/**
 * Pure invoice rules, safe on the server and in the browser.
 */

const round2 = (n: number) => Math.round(n * 100) / 100;

export function lineAmount(qty: number, rate: number) {
  return round2(qty * rate);
}

/** Subtotal, discount and a total rounded to whole rupees. */
export function invoiceTotals(lines: { qty: number; rate: number }[], discount = 0) {
  const subtotal = round2(lines.reduce((s, l) => s + lineAmount(l.qty, l.rate), 0));
  const beforeRound = round2(Math.max(0, subtotal - discount));
  const total = Math.round(beforeRound);
  return { subtotal, discount: round2(discount), roundOff: round2(total - beforeRound), total };
}

/** "KRS-2026/27/5733" from prefix, financial year "2026-27" and sequence. */
export function invoiceNumber(prefix: string, financialYear: string, seq: number) {
  return `${prefix}-${financialYear.replace("-", "/")}/${seq}`;
}

const ones = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function belowHundred(n: number) {
  return n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ""}`;
}

function belowThousand(n: number) {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  return [h ? `${ones[h]} Hundred` : "", rest ? belowHundred(rest) : ""].filter(Boolean).join(" ");
}

/** Indian numbering: 1,23,456 → "One Lakh Twenty Three Thousand Four Hundred Fifty Six". */
export function numberInWords(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(n / 1_00_00_000);
  const lakh = Math.floor((n % 1_00_00_000) / 1_00_000);
  const thousand = Math.floor((n % 1_00_000) / 1000);
  const rest = n % 1000;
  if (crore) parts.push(`${numberInWords(crore)} Crore`);
  if (lakh) parts.push(`${belowHundred(lakh)} Lakh`);
  if (thousand) parts.push(`${belowHundred(thousand)} Thousand`);
  if (rest) parts.push(belowThousand(rest));
  return parts.join(" ");
}

export function rupeesInWords(amount: number) {
  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  return `Rupees ${numberInWords(rupees)}${paise ? ` and ${numberInWords(paise)} Paise` : ""} Only`;
}
