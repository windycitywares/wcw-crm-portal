# Roadmap after v1 (agreed 2026-11-30)

The CRM runs the Etsy business end to end: listings, orders, supplier costs and payments, tickets, campaigns, help.
This is what comes next, in the order that moves the business most. Each numbered item is one small PR, green and
safe to deploy alone (see `WORKING_IN_BATCHES.md`). Biggest pain named by the owner: **getting more sales**.

**Rule for every campaign item:** email only people who are not Etsy buyers (B2B contacts, shop customers, leads).
Etsy buyers are never contacted outside Etsy.

## Phase 1: sell more
1. Shop go-live checklist: live Stripe keys, tax rate, move to the main domain, indexing on. Needs owner actions
   (keys are entered by the owner, never in chat).
2. B2B prospects: funeral homes and pet crematories as accounts; CSV import for lead lists; a *wholesale* tier.
3. Quotes: turn a deal into a quote the customer can accept, from the existing deal lines.
4. Outreach campaigns aimed at the B2B contacts (templates + segments; unsubscribe and suppression already built).
5. AI-drafted replies and listing text, approved by a person before anything is sent.

## Phase 2: know true profit
6. Import Etsy fees so order profit stops showing marketplace fees as missing.
7. Profit by product, size and supplier.
8. Alerts when a margin or a supplier cost changes.

## Phase 3: fulfil faster
9. A "today" screen: orders to buy, to ship, and at risk of being late (`ship_by`).
10. A purchase order to the supplier, carrying the buyer's personalisation details.
11. Supplier scorecards and payables ageing.
12. Tracking sent back to Etsy (only when the owner switches Etsy updates on; off today).

## Phase 4: care
13. Gentle reply templates and a replacement/refund flow with a supplier claim.

## Findings from the 2026-11-26 test run (no code bugs)
- The seeded *Urgent* SLA policy is inactive, so urgent tickets get no deadline. Owner decides whether to switch it on.
- In test mode, new rows get ids from 1,000,000, which breaks the 7-digit SKU rule when a new urn type is created.
  Live data is unaffected.
