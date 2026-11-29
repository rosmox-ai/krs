import { addDays, addMonths, financialYear, monthStart, type IsoDate } from "@/lib/dates";

export type RangePreset = { id: string; label: string; from: IsoDate; to: IsoDate };

/** Quick date ranges for reports. */
export function rangePresets(today: IsoDate, fyStartMonth: number): RangePreset[] {
  const thisMonth = monthStart(today);
  const lastMonth = addMonths(thisMonth, -1);
  const fyStartYear = Number(financialYear(today, fyStartMonth).slice(0, 4));
  const fyStart = `${fyStartYear}-${String(fyStartMonth).padStart(2, "0")}-01`;
  return [
    { id: "today", label: "Today", from: today, to: today },
    { id: "7d", label: "Last 7 days", from: addDays(today, -6), to: today },
    { id: "month", label: "This month", from: thisMonth, to: today },
    { id: "last-month", label: "Last month", from: lastMonth, to: addDays(thisMonth, -1) },
    { id: "fy", label: "This year", from: fyStart, to: today },
  ];
}
