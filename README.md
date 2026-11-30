# KRS Farm Fresh

A web app for a fruit and vegetable wholesaler, with two sides:

- **Portal** (`/portal`): customers order for each of their locations and follow each order's status. They see no prices or bills.
- **Admin** (`/admin`): the owner handles orders, the daily order sheet, invoices, customer price lists (with expiry dates) and payments.

This is the prototype, and it will grow into the real product. All words in the code are general (items, customers, locations, price lists), so any wholesale business can use it.

## Run it

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. While `DEMO_MODE` is on, the sign-in page shows one-tap demo accounts.

### Demo accounts (seed data)

| Role | Phone | PIN |
|---|---|---|
| Owner | 9900000001 | 1234 |
| Customer – Greenfield Hospitals (3 locations) | 9900000002 | 1111 |
| Customer – Sunrise International School | 9900000003 | 2222 |

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Start the dev server |
| `pnpm build` | Build for production (also runs the type check) |
| `pnpm lint` | Run ESLint |
| `pnpm seed:check` | Check every seed file against its schema |
| `pnpm db:reset` | Throw away saved demo changes and go back to the seed data |

## How the code is organised

```
data/seed/            Seed data (JSON). Dates like "@today+1" are relative to the day the app starts.
data/runtime/         Saved demo changes (git-ignored).
src/
  app/
    login/            Sign-in page
    admin/            Owner side (layout + pages)
    portal/           Customer side (layout + pages)
  modules/<feature>/  One folder per feature
    schema.ts         Zod schema and types: the single source of truth for the data
    repository.ts     Storage access for this feature
    rules.ts          Pure business rules (no I/O; safe in the browser too)
    service.ts        Business actions that combine repositories and rules
    queries.ts        Read models for pages (joined, display-ready data)
    components/       UI for this feature
    actions.ts        Server actions for this feature (always check the role first)
  lib/
    db/               Repository interface + JSON/in-memory store
    forms.ts          Form result type, Zod error mapping, RuleError
    auth/             Session cookie, PIN check, role guards, sign-in actions
    dates.ts          Business dates (YYYY-MM-DD, Asia/Kolkata), financial year
    format.ts         ₹ and date formatting (en-IN)
  components/ui/      Shared UI building blocks (button, card, badge…)
  components/layout/  App chrome (navigation, brand, user menu)
  proxy.ts            Sends signed-out visitors to /login and each role to its own area
```

How a request flows: a page or server action → `lib/auth` (who is asking?) → a module's service or query → repositories → store.

### Moving to a real database

Every storage call goes through the `Repository<T>` interface in `src/lib/db/types.ts`. To switch to a database such as Postgres with Prisma:

1. Write a database version of each `modules/*/repository.ts`, keeping the same method names.
2. Replace `nextSequence()` in `src/lib/db/counters.ts` with a database sequence.

Pages, services and rules stay as they are.

### Things to know

- **Next.js 16 with Cache Components.** Anything that depends on the signed-in user renders per request. `getSessionUser()` calls `connection()` for this. The business profile shown in headers is cached with the `business` tag, so call `updateTag("business")` after editing settings.
- **Data saving.** Changes are saved to `data/runtime/db.json`. Set `DATA_PERSIST=false` on hosts where files can't be written (serverless); data then lives in memory only.
- **No GST or tax.** Invoices have an optional `taxId` field on the business, but there is no tax calculation.
- **Price lists.** A customer's price list applies between `validFrom` and `validTo`. Outside those dates, the item's `defaultRate` is used. The owner is warned `priceExpiryWarningDays` days before a list expires. A customer's lists can't overlap; **Renew** copies a list to the next period (optionally +/- a %) and ends the old one the day before the new one starts.
- **Forms.** Server actions validate with the module's Zod input schema, business rules throw `RuleError` (`src/lib/forms.ts`), and pages refresh with `refresh()` from `next/cache`.
- **Orders.** Statuses go New → Confirmed → Packed → On the way → Delivered (or Cancelled). Customers can change or cancel only while an order is New. Orders don't store rates; the owner's estimate uses the customer's price list for the delivery date, and the invoice fixes the final rates.
- **Customers never see rates.** The portal has no prices page, and ordering shows items and quantities only (the portal gets no rates or price lists at all). Rates, price lists and their expiry are owner-only. Customers also don't see invoices, payments or what they owe; the owner sends bills (print/PDF or WhatsApp) from the admin side.
- **Order sheet.** `modules/orders/sheet.ts` builds the grid for a delivery date from all non-cancelled orders; several orders for one location on one day add up in one column. Ticks are stored as `packed` on each order line. When a location is fully ticked, "Mark packed" moves its orders to Packed.
- **Billing and balances.** What a customer owes = opening balance + issued invoices − payments (`modules/accounts`). Invoice lines copy the item name, unit and rate, so later price changes never alter a bill. A billed order can't be edited or cancelled; change or cancel the invoice instead (cancelling frees the orders to be billed again and removes a "paid on delivery" payment). Invoice numbers come from the `invoice:<financial year>` counter in `data/seed/counters.json`; set it to the last number used in the old app.
- **Reports.** `modules/reports` reads issued invoices and payments for a date range; `/admin/reports/export` streams CSV (owner and staff only).
- **Settings.** Business details are cached (`'use cache'` + `cacheTag("business")`); saving calls `updateTag` so headers and bills update at once. "Next invoice number" can't go back to a number already used.
- **PDF.** "Print / PDF" uses the browser's print dialog, where "Save as PDF" makes the file. No PDF library is needed.
- **Dev server and new server actions.** If you add a new server action while `next dev` is running and it fails with "Cannot read properties of undefined (reading 'apply')", restart `next dev`.
- **WhatsApp paste.** `modules/orders/parse-order-text.ts` is a pure parser (no AI service, works offline). It matches item names, the item's "Other names" (aliases) and close spellings. When the owner matches a line by hand, that name is saved as an alias.
- **Loading states.** Every page folder that reads the session has a `loading.tsx`. Without it, Next.js warns that client navigations to that page can't be instant.

## Build phases

1. **Foundation** ✅ project setup, design system, data layer, seed data, sign-in, both layouts, owner "Today" dashboard, customer home
2. **Setup screens** ✅ items (inline rate editing), customers with locations and ordering logins, price lists with validity dates, expiry warnings, renewal (+/- %) and overlap checks
3. **Ordering** ✅ customer ordering per location (repeat last order, change/cancel until confirmed), owner order inbox by day with quick confirm, status flow, new/edit order, paste from WhatsApp (reads quantities and units, learns local item names)
4. **Daily order sheet** ✅ items × locations grid like the paper order book (tap to tick packed), per-location packing checklist, totals by item, A3 landscape print (optionally with every item as blank rows)
5. **Billing** ✅ invoices from delivered orders (one per location and day, delivered quantities and rates editable), numbering that continues the old app (KRS-2026/27/5733…), A4 print / save as PDF, send on WhatsApp, cash invoices paid on delivery, payments, money owed, account statements (owner only)
6. **Finish** ✅ reports (sales by day, customer, item, payments, CSV export), settings (business details, next invoice number, expiry warning, demo reset), printable customer rate sheet, billing on the Today dashboard, phone check of every page, [demo walkthrough](docs/demo-walkthrough.md)

## Before going live

- Set `SESSION_SECRET` (a long random string) and `DEMO_MODE=false`; this hides the demo sign-in buttons and the reset button.
- Move storage to a real database (see *Moving to a real database* above). The JSON file is fine for a demo, not for daily use by several people.
- Load real data: items and rates, customers and locations, opening balances, and the next invoice number (Settings).
- Give each customer a login (Customers → customer → Ordering logins).
- Add backups, and HTTPS on the host.
