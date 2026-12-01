# Fragrance formats: review and rollout plan

Reviewed: 27 November 2026. Status: proposal; application and database changes have not started.

## Confirmed requirements

- Keep the present storefront presentation centred on 50 ml perfume.
- The default perfume selection remains 50 ml.
- Add 100 ml perfume, with a separately configured price for each fragrance. Do not calculate it as twice the 50 ml price.
- Add 12 ml attar at INR 500 per unit for every enabled attar fragrance.
- Recommend a conservative offer policy before implementation. New-format promotions have not been decided.
- Keep administration compact, using fields, rows, statuses and actions without explanatory paragraphs.

## Current implementation findings

This review inspected repository code, not live database configuration or supplier formulation records. Defaults below are code defaults and may differ from saved production settings.

| Area | Current implementation | Required treatment |
| --- | --- | --- |
| Catalog | `db/schema.ts` stores one price, size, image list and availability badge set per product. | Add purchasable variants beneath the existing fragrance. |
| Storefront size | `lib/db/products.ts:getCustomerFacingSize` returns 50ml for normal fragrances, regardless of the stored size. | Keep this as the default display projection; obtain other formats from explicit variants. |
| Cart | `context/CartContext.tsx` merges, removes and changes quantity by `id`. | Give distinct variants distinct cart identities while retaining parent fragrance identity. |
| Request validation | `lib/secure-checkout.ts:cartSchema` accepts product identity but no variant identity. | Validate the variant, its parent, availability and canonical price on the server. |
| Resume | `lib/checkout-resume-cart.ts` restores price and size using a product-ID lookup. | Restore the selected variant exactly. Never substitute 50 ml for a missing new-format variant. |
| Buy/get | `lib/cart-discounts.ts` identifies eligible units through normalized 50ml text. | Replace size-text eligibility with trusted format and explicit offer scope. |
| Coupon targeting | `lib/growth/rules.ts` and `lib/growth/store.ts` support product/category targeting, without format targeting. | Add format/variant scope and preserve existing product/category restrictions. |
| Concentration | `lib/fragrance-concentration.ts`, product details and SEO add shared 30–40% perfume-oil copy. | Make concentration, application and performance copy format aware. |
| Availability | Products expose sold-out/coming-soon badges; no counted product inventory field was found in the reviewed schema. | Support independent variant availability; do not claim oversell protection without counted inventory. |
| Gifts/shipping | Cart gifts and server gifts use merchandise subtotal. Shipping uses a configured threshold; welcome discounts can currently waive shipping. | Make eligibility bases explicit and identical across cart, quote and order creation. |
| Backups | `lib/google-backup/catalog.ts` uses field allowlists for cart snapshots, coupon rules and table data. | Register variant tables and every new snapshot/rule field before launch. |
| History/admin | Manual orders, repeat orders and order edits use product IDs; messages and customer views include size. | Carry exact format, volume, SKU and frozen pricing through every path. |

Existing source IDs sometimes contain volume-like text. Do not infer the HUME sale size or rename products from those IDs: preserve route aliases and explicitly map the current 50 ml offering.

## Storefront and product-page design

1. Home, collections, recommendations, perfume finder and ordinary search results continue to show one card per fragrance, using its 50 ml price and existing image treatment.
2. Card quick-add always targets 50 ml. Do not use the lowest variant price or replace prices with an attar-led “from INR 500”.
3. On a product page, introduce one compact, accessible selector near the price and purchase controls:

   `Perfume 50 ml [selected] | Perfume 100 ml | Attar 12 ml`

4. Use the current typography, neutral colours and restrained accent treatment. Give selected, focused, disabled and sold-out options distinct states with readable mobile tap targets.
5. On selection, update the main price, gallery, concentration, availability, offer text, quantity controls, Add to Bag, any sticky purchase bar, and WhatsApp product details together. One shared selection state must control them all.
6. Show attar as `Attar · 12 ml · INR 500`; show formulation claims only when verified. Avoid presenting it as 12 ml spray perfume.
7. Ordinary product entry defaults to 50 ml. A deliberate variant link or checkout restoration may select its exact variant. Navigating to another fragrance resets the ordinary selection to 50 ml.
8. If 50 ml sells out, keep its price and sold-out state on ordinary cards. Expose available alternatives on the product page without silently changing the default purchase.
9. A 100 ml option with no configured valid price remains a draft and cannot be purchased. Never inherit a price from 50 ml or another fragrance.
10. Keep current canonical product URLs. Variant query links can support explicit sharing; validate them and define a visible unavailable state for disabled/deleted variants.

## Data and compatibility design

- Keep the existing product as the fragrance parent: its name, inspiration, shared notes and route remain stable.
- Add a `product_variants` relation with stable variant identity, parent product identity, unique SKU, format (`perfume` or `attar`), numeric volume, currency, price, publication/availability state, media and applicable fulfilment metadata.
- Keep format separate from volume and concentration. A 50 ml attar, if ever introduced, must not qualify as 50 ml perfume merely because the volume matches.
- Enforce uniqueness for a fragrance's format/volume combination and SKU. Validate positive volumes and prices in integer minor currency units at calculation boundaries.
- Give 100 ml variants independent prices. Enforce the launch attar price of 50000 paise centrally on the server and reflect it in administration; do not allow individual attar rows to diverge silently.
- Backfill the default 50 ml variant without changing existing sale prices, routes or order snapshots. Keep legacy product price/size consumers synchronized during the transition through one defined write path.
- Distinguish the parent product ID, variant ID and cart line identity. Existing 50 ml line IDs may stay compatible; new-format lines receive unique identities. Audit all code that currently assumes cart `id` is a product ID.
- Only recognized legacy perfume cart entries with no variant identity may resolve to their mapped 50 ml default. Explicit but invalid variant identities must fail validation.
- Do not apply the legacy perfume adapter to naturals, spaces, rose water, car fragrances, accessories, kits or discovery sets.
- Persist both parent and variant identity plus purchased name, format, volume, SKU, unit price, quantity and allocated discounts in order snapshots. Historical display must work even if a variant is archived later.
- Retain archived variants and their references; prefer archival over deletion once referenced by an order.
- Keep 50 ml as an explicit storefront default, rather than relying on sorting or choosing the cheapest/first available variant.

## Recommended offer policy for launch

These are proposed rules, not configured promotions.

| Benefit | 50 ml perfume | 100 ml perfume | 12 ml attar |
| --- | --- | --- | --- |
| Existing buy/get offers | Preserve current terms | Excluded | Excluded |
| Existing perfume coupons | Preserve current intended scope | No automatic inheritance | No automatic inheritance |
| New-format coupons | Only if explicitly targeted | Separate explicit scope | Separate explicit scope |
| Welcome-back discount | Preserve current behaviour for existing items | Excluded initially | Excluded initially |
| Referral discount | Preserve current behaviour for existing items | Excluded initially | Excluded initially |
| Coin redemption/earning | Preserve current behaviour for existing items | Explicitly disabled initially | Explicitly disabled initially |
| Shipping and spend gifts | Keep the current configured order policy | Count actual merchandise spend | Count actual merchandise spend |

- Start with one coupon per order, matching the current cart's single-code selection. Mixed carts may contain all formats, but only matching lines receive that coupon's discount.
- Do not automatically apply separate coupons to each format or combine bundle and percentage offers on the same units. Multiple simultaneous format offers can be introduced later with explicit allocation and precedence rules.
- Migration must assign explicit intended scopes to existing coupons; a parent-product match must not accidentally include newly created variants. Preserve unrelated non-perfume offers.
- For new scoped offers, define the minimum spend against eligible merchandise and define free units from eligible quantities only. Preserve existing offer semantics until a deliberate policy change is approved.
- For buy/get, define repetition, maximum free units, cheapest eligible unit selection, ties and product restrictions. Use the same eligibility predicate for both counting units and selecting free units.
- Return server-calculated line discounts and eligibility reasons for cart display. Do not reconstruct different format rules independently in the drawer and checkout.
- Revalidate after quantity changes, line removal, variant change, sign-in, coupon expiry and price/availability updates. Reprice before payment and require review of a changed total.
- Preserve the current configured shipping/gift calculation basis at launch. Any change from pre-discount to post-discount thresholds is a separate business decision.
- Code defaults are INR 500 free delivery, INR 100 below that threshold, and gift thresholds of INR 1699 and INR 2499. At the default threshold, one INR 500 attar gets free delivery because the shipping charge applies only below 500. Check saved production controls and margin before enabling attar.
- Generic storefront offer banners and offer-builder entry points must state 50 ml eligibility where relevant, so they do not imply that all formats qualify.

## Edge-case and acceptance matrix

| Scenario | Required result |
| --- | --- |
| Existing browser cart after deployment | Existing eligible perfume items restore as their 50 ml variants with quantities retained. |
| Same fragrance in all three formats | Three independent lines; quantity/remove actions affect only the chosen line. |
| Add the same variant twice | Merge that variant's quantity; enforce the aggregate quantity limit server-side. |
| Duplicate or contradictory identities in a request | Normalize only well-defined legacy entries; reject invalid parent/variant combinations and duplicates that bypass limits. |
| Client changes price, size, format, image or discount | Server derives canonical values and offer eligibility from the persisted variant. |
| Three 50 ml bottles plus one 100 ml bottle under Buy 3 Get 1 | No free bottle; the 100 ml bottle does not complete the four eligible units. |
| Four eligible 50 ml bottles plus 100 ml and attar | Only an eligible 50 ml unit is free; other formats retain their prices. |
| Attar someday has 50 ml volume | It remains excluded from 50 ml perfume offers unless explicitly targeted. |
| Product/category-restricted bundle coupon | Both the paid-unit count and free-unit selection respect all restrictions. |
| Mixed prices and repeated bundle quantities | Correct number of lowest-priced eligible free units, with stable allocation and caps. |
| Remove an eligible bundle unit | Eligibility, line discounts, gifts and totals update together; no stale free item. |
| Ineligible items push whole-cart spend over a coupon minimum | New scoped offer uses its defined eligible-spend basis; no accidental qualification. |
| INR 500 attar at the delivery threshold | Match the saved shipping policy exactly; do not assume paid shipping. |
| Welcome reward in a mixed cart | Discount only its permitted existing-item scope; separately define any shipping waiver. |
| Coins/referral in a mixed cart | Excluded-format value cannot enlarge eligible redemption or reward amounts. |
| Coupon expires or reaches usage limit during checkout | Validate at submission; display a reviewed replacement total before charging. |
| Variant sells out while in cart | Preserve the cart and report the exact unavailable variant; do not substitute another format. |
| 50 ml sold out, other formats available | Default remains 50 ml sold out; product page allows deliberate alternate selection. |
| 100 ml price missing/zero/invalid | Variant cannot publish or purchase; existing 50 ml remains functional. |
| Variant image missing | Use an explicitly labelled image fallback or keep the variant in draft; do not imply a 50 ml bottle is attar packaging. |
| Shared stock across formats | A badge cannot guarantee stock allocation. Choose independent stock pools or a shared oil/packaging model before promising counts. |
| Counted stock introduced | Transactional reservations, expiry, payment retries, cancellation release and duplicate-webhook handling must prevent overselling/double deduction. |
| Resume an old draft | Resolve exact intended variant, refresh unpaid pricing under the existing policy, and report changes. |
| Resume an explicit new variant that is now disabled | Show an actionable unavailable state; never default it to 50 ml. |
| An already placed order has a pending payment | Preserve its frozen order/payment amount and purchased variant snapshot; apply a defined expiry/fulfilment policy instead of silently repricing. |
| Paid order after catalog price change | Receipt, invoice, tracking and history retain the purchase-time format and amounts. |
| Payment retry or duplicate callback | One order and one payment benefit/stock effect; no repeated coupon or reward consumption. |
| COD or partial online payment | Eligibility and payable/balance amounts use the canonical mixed-format total and existing payment rules. |
| Admin order create/edit/repeat | Picker displays format, volume, SKU and price; repeat orders use exact variants and review current availability/pricing. |
| Partial return/refund of an offer order | Use frozen line discount allocations; refund cannot exceed that line's allocated paid amount. Define bundle-return treatment before enabling new offers. |
| Manual price override | Keep authorization and audit trail; do not overwrite catalog variant prices or lose format identity. |
| Email, WhatsApp, packing and invoice output | Include format and volume so 12 ml attar cannot be packed as a 50 ml perfume. |
| Fulfilment integrations | Review SKU mapping, package weights and dimensions for 12 ml, 50 ml, 100 ml and mixed orders. |
| Discovery samples and five-fragrance kits | Keep current spray/sample definitions; attar is not automatically an eligible substitute. |
| Reviews and performance copy | Shared scent reviews remain attributable; do not present existing spray performance as verified attar experience. Capture purchased format for new reviews where available. |
| Formulation selection | Attar never inherits Extrait de Parfum, 30–40% spray copy or spray instructions. |
| Product feed/schema | Price, availability, selected format and landing destination agree. Keep ordinary listings on 50 ml; publish variant feed entries only intentionally. |
| Ads, analytics and attribution | Track parent fragrance plus variant/format/volume; distinguish attar purchases from 50 ml bottle conversion. Review hard-coded 50ml customer-segment queries. |
| Cached or fallback catalog during an outage | Keep existing storefront resilience, but fail closed for new-format purchase when its authoritative price or availability cannot be verified. |
| Mobile, keyboard and browser back | Selector, price, gallery and purchase controls remain synchronized and accessible. |
| Backup and restore | Preserve variant tables, identities, snapshots, coupon scopes and configuration through a verified round trip. |
| Emergency launch disable | Hide/block new additions without deleting variant records or breaking existing order history and payment handling. |

## Attar concentration and claims

The requested positioning is 100% concentration. Treat that as an unverified formulation claim until the actual finished attar formula and supplier documentation support it. An alcohol-free oil format and a finished product containing 100% fragrance concentrate are different claims.

IFRA states that quantitative limits apply to the finished consumer product for its intended use. Check each attar formulation against the applicable documentation before enabling direct-skin-use claims. Do not turn concentration alone into a guaranteed “best performance” claim; use product-specific evidence for longevity or projection promises.

Source: [IFRA — Using the Standards](https://ifrafragrance.org/using-the-standards).

## Compact administration

- Add a Variants table inside the existing product editor: Format, Volume, Price, SKU, Status, Image.
- Keep 50 ml marked Default. Give 100 ml an editable price for each fragrance.
- Show attar as 12 ml and INR 500 with centrally enforced launch values.
- Offer controls: Formats, Products/Categories, Minimum eligible spend, Discount/Cap, Dates, Usage limits and stacking policy where supported.
- Add format filters to orders and reports. Identify variant availability independently.
- Show concise validation errors for incomplete pricing, invalid SKUs or unsupported publication states.

## Implementation sequence and release gates

1. Finalize the policy: confirm the proposed offer exclusions, shipping/gift treatment, launch fragrance availability, 100 ml price list, and verified attar formulation/media. Work on generic variant support can proceed before every price is ready; incomplete variants stay unpublished.
2. Add the variant schema and compatibility adapter; backfill only the existing 50 ml variants. Verify counts, parent mappings and prices without exposing new formats.
3. Update server catalog resolution, validation, canonical quoting, scoped discounts and snapshots. Cover saved checkout, admin/manual orders, fulfilment and backups before enabling purchase controls.
4. Add the compact product-page selector behind a feature flag. Keep home/collection cards and quick-add on 50 ml. Preview mobile and desktop with representative fragrances and mixed carts.
5. Pass meaningful automated tests for identity, legacy compatibility, mixed-cart offer arithmetic, price tampering, availability, payment amounts, refunds and backup preservation. Run existing checkout, growth, discovery, order-edit and manual-order regressions, TypeScript/build checks and relevant lint checks.
6. Validate migrations and mixed-format purchase flows in an isolated environment, including payment test mode and restoration. Do not create real customer charges or send unsolicited customer notifications during verification.
7. Publish a small enabled set with configured prices/media and monitor validation failures, total mismatches and fulfilment identity. Expand only after those flows pass.
8. Keep a launch-disable switch. Roll back exposure using a compatible release; do not destructively remove schema or variants referenced by placed orders.

## Review outcome

The safe design is one fragrance with explicit purchasable variants, a fixed 50 ml storefront default, per-fragrance 100 ml pricing and centrally enforced INR 500 / 12 ml attar pricing. Offer eligibility must be an explicit server rule rather than an inference from product IDs or size labels. No application code, live settings, production data or promotions were changed as part of this review.
