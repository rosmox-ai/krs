import "server-only";

import type { IsoDate } from "@/lib/dates";
import { getCatalog } from "@/modules/catalog/queries";
import { customerRepository, locationRepository } from "@/modules/customers/repository";

import { orderRepository } from "./repository";
import type { OrderStatus } from "./schema";

export type SheetColumn = {
  locationId: string;
  locationName: string;
  customerName: string;
  route: string;
  orders: { id: string; number: string; status: OrderStatus; notes: string }[];
};

export type SheetCell = { qty: number; packed: boolean };

export type SheetRow = {
  itemId: string;
  name: string;
  unit: string;
  categoryId: string;
  /** By location id. */
  cells: Record<string, SheetCell>;
  total: number;
  packedTotal: number;
};

/**
 * The daily order book: items (rows) × delivery locations (columns) for
 * every non-cancelled order of a delivery date. Several orders for one
 * location on the same day add up in one column.
 */
export async function getOrderSheet(date: IsoDate) {
  const [orders, customers, locations, catalog] = await Promise.all([
    orderRepository.listByDeliveryDate(date),
    customerRepository.findMany(),
    locationRepository.findMany(),
    getCatalog(),
  ]);
  const customerById = new Map(customers.map((c) => [c.id, c]));
  const locationById = new Map(locations.map((l) => [l.id, l]));
  const active = orders.filter((o) => o.status !== "cancelled");

  const columnsById = new Map<string, SheetColumn>();
  const rowsById = new Map<string, SheetRow>();
  const itemById = new Map(catalog.items.map((i) => [i.id, i]));

  for (const order of active) {
    const loc = locationById.get(order.locationId);
    let col = columnsById.get(order.locationId);
    if (!col) {
      col = {
        locationId: order.locationId,
        locationName: loc?.name ?? "Unknown",
        customerName: customerById.get(order.customerId)?.name ?? "Unknown",
        route: loc?.route ?? "",
        orders: [],
      };
      columnsById.set(order.locationId, col);
    }
    col.orders.push({ id: order.id, number: order.number, status: order.status, notes: order.notes });

    for (const line of order.lines) {
      const item = itemById.get(line.itemId);
      let row = rowsById.get(line.itemId);
      if (!row) {
        row = {
          itemId: line.itemId,
          name: item?.name ?? "Removed item",
          unit: item?.unitSymbol ?? "",
          categoryId: item?.categoryId ?? "",
          cells: {},
          total: 0,
          packedTotal: 0,
        };
        rowsById.set(line.itemId, row);
      }
      const cell = row.cells[order.locationId] ?? { qty: 0, packed: true };
      cell.qty = Math.round((cell.qty + line.qty) * 1000) / 1000;
      // A cell is ticked only when every order's line in it is packed.
      cell.packed = cell.packed && Boolean(line.packed);
      row.cells[order.locationId] = cell;
    }
  }

  for (const row of rowsById.values()) {
    const cells = Object.values(row.cells);
    row.total = Math.round(cells.reduce((s, c) => s + c.qty, 0) * 1000) / 1000;
    row.packedTotal = cells.filter((c) => c.packed).length;
  }

  const order = new Map(catalog.items.map((i, n) => [i.id, n]));
  const columns = [...columnsById.values()].sort(
    (a, b) =>
      (a.route || "~").localeCompare(b.route || "~") ||
      a.customerName.localeCompare(b.customerName) ||
      a.locationName.localeCompare(b.locationName),
  );
  const rows = [...rowsById.values()].sort(
    (a, b) => (order.get(a.itemId) ?? 1e9) - (order.get(b.itemId) ?? 1e9),
  );
  // Every active item, for printing a full blank book like the paper one.
  const allItems = catalog.items
    .filter((i) => i.active)
    .map((i) => ({ itemId: i.id, name: i.name, unit: i.unitSymbol }));

  const cellCount = rows.reduce((s, r) => s + Object.keys(r.cells).length, 0);
  const packedCount = rows.reduce((s, r) => s + r.packedTotal, 0);

  return { columns, rows, allItems, categories: catalog.categories, cellCount, packedCount };
}

export type OrderSheet = Awaited<ReturnType<typeof getOrderSheet>>;
