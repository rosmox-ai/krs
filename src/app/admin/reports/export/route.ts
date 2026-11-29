import { type NextRequest } from "next/server";

import { getSessionUser } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { getSalesReport, toCsv } from "@/modules/reports/service";

const isDate = (v: string | null): v is string => Boolean(v && /^\d{4}-\d{2}-\d{2}$/.test(v));

/** CSV downloads for the reports page: ?type=invoices|items|customers&from&to */
export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role === "client") return new Response("Not allowed", { status: 403 });

  const params = request.nextUrl.searchParams;
  const today = todayIso();
  const from = isDate(params.get("from")) ? params.get("from")! : today;
  const to = isDate(params.get("to")) ? params.get("to")! : today;
  const type = params.get("type") ?? "invoices";
  const report = await getSalesReport(from, to);

  let rows: (string | number)[][];
  if (type === "items") {
    rows = [["Item", "Unit", "Quantity", "Amount"], ...report.byItem.map((i) => [i.name, i.unit, i.qty, i.amount])];
  } else if (type === "customers") {
    rows = [
      ["Customer", "Invoices", "Amount"],
      ...report.byCustomer.map((c) => [c.name, c.invoices, c.total]),
    ];
  } else {
    rows = [
      ["Invoice", "Date", "Customer", "Location", "Payment", "Total"],
      ...report.invoices.map((i) => [i.number, i.date, i.customer, i.location, i.paymentType, i.total]),
    ];
  }

  return new Response(`﻿${toCsv(rows)}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${type}-${from}-to-${to}.csv"`,
    },
  });
}
