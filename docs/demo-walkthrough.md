# Demo walkthrough (about 15 minutes)

A script for showing the prototype to the owner. It follows his day: orders come in, he packs from the order book, bills, and collects payments. Start each demo from fresh data (**Settings → Reset demo data**, or `pnpm db:reset` and restart).

Have two screens ready: a laptop signed in as the **owner**, and a phone (or the browser in phone size) signed in as a **customer** (Greenfield Hospitals). The sign-in page has one-tap demo buttons.

## 1. The customer orders on the phone (3 min)

Signed in as **Greenfield Hospitals**:

1. **Home** shows the three delivery locations. Tap **Whitefield**.
2. Delivery is set to **Tomorrow**. Tap **Repeat last order**, then change a couple of quantities with + and −.
3. Point out the rates: they come from Greenfield's own price list, and the estimate updates as quantities change.
4. **Place order**. The order shows **New** with the progress steps. It can still be changed or cancelled until it's confirmed.

*Point to make:* no more typing WhatsApp lists into the computer; the customer does it, per location.

## 2. The owner sees it, plus a WhatsApp order (3 min)

Signed in as **Owner**:

1. **Today** shows new orders, what to pack, price lists running out, deliveries to bill and money owed.
2. **Orders → Tomorrow**: Greenfield's new order is there. Tap **Confirm**.
3. **Paste from WhatsApp**: pick *Sunrise International School*, paste a list like:

   ```
   Good morning sir
   Onion 10kg
   Tomatos - 5 kg
   Bhindi 3 kgs
   coriander 500g
   eggs 2 dozen
   Please deliver before 7am
   ```

   It reads quantities and units, fixes spelling ("Tomatos"), knows local names ("Bhindi" = Ladies Finger) and ignores the greeting. Add the "deliver before 7am" line to the note. **Create order**.

*Point to make:* customers who still use WhatsApp are handled in seconds, and the app learns new names as he matches them.

## 3. The order book (3 min)

1. **Order sheet** shows the same grid as his paper Daily Order Book: items down, locations across, totals on the right.
2. Tap quantities as they're packed: they turn green with a tick.
3. Switch to **By location** (good for the phone in the godown): tick items, then **Mark packed**.
4. **By item** shows total quantity per item, for buying at the market.
5. **Print** gives A3 landscape like the paper book. Tick **Print all items** for blank rows to write in extras.

## 4. Billing (3 min)

1. **Invoices → Ready to bill** shows one card per location and day. Tap **Bill** on Greenfield Hebbal.
2. Change one delivered quantity (it was short by 2 kg). Set one item to 0 (not sent). The total updates.
3. **Create invoice**. The number continues his old series (KRS-2026/27/5733…), and the layout matches his current bill.
4. **Print / PDF**, or **Send on WhatsApp**.
5. Open **Greenfield's account**: opening balance, invoices, payments and running balance. **Record payment** (UPI) and watch the balance drop.

## 5. Price expiry, his new request (2 min)

1. **Price lists**: Sunrise's list has **Expired** (they're now on default rates), and Metro's is **Expiring soon**.
2. Open Sunrise → **Renew** → 3 months, **+5 %**, rounded to whole rupees. The new list starts today. (For a list that hasn't ended yet, like Metro's, the new one starts the day after it ends.)
3. **Print rates** gives the customer rate sheet he hands out today.

## 6. Wrap-up (1 min)

- **Reports**: sales by day, customer and item, money received, CSV for the accountant.
- **Settings**: business details on bills, next invoice number, how many days ahead to warn about expiring rates.
- Everything works on the phone as well as the computer.

## Questions to ask the owner

- Who else needs a login (staff for packing, a driver)?
- Should customers see rates while ordering, or only on the bill?
- Is there an order cut-off time (e.g. no changes after 9 pm)?
- Does he want payments matched to specific bills, or is a running balance enough?
- Which old customers, balances and the last invoice number should we load before going live?
