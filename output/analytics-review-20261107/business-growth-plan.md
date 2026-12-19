# HUME: business decisions from the analytics

Prepared 7 November 2026. Cloudflare rechecked through 04:45 IST; historical sales window ends 04:18 IST. Catalog flags checked at 04:56 IST. This was read-only: no website, marketing, customer-message, database or Cloudflare setting changes.

## What the numbers say commercially

Across the store, the 30-day records show 22 fully captured orders with gross order value of INR 26,527.80 and average order value of INR 1,205.81. The `.com` subset contributes 13 fully captured orders, INR 15,820.45, AOV INR 1,216.96. Its latest seven days contribute 8 full orders and INR 10,387.25. These amounts include shipping/fees where charged; they are not profit or an independently reconciled accounting ledger.

Eight additional partial-COD orders across the store have INR 1,748 in recorded advance payments. Their INR 8,729.45 basket value must not be counted as fully collected cash. Manually recorded external receipts are separate.

The strongest design signal is mobile: linked session metadata associates 7 of the 8 latest weekly fully captured `.com` orders with mobile/tablet, and 25 of 30 all-store captured orders with mobile/tablet. This is a small sample and device attribution is inferred, but it supports putting mobile product selection, bag clarity and payment completion first.

## Choose a small product focus

Thirty-day `.com` activity, after the previous internal/testing/automation exclusions:

| HUME product | Stored IDs adding to cart | Fully paid units | Other units with COD advance |
|---|---:|---:|---:|
| Strong with you | 36 | 2 | 0 |
| Aventus | 23 | 4 | 0 |
| The Blue | 20 | 2 | 1 |
| Sauvage | 18 | 3 | 1 |
| Discovery Set | 15 | 2 kits | 0 |

Gifts and zero-price snapshot items are excluded. Kits are normalized across dynamic IDs and their individual sample selections are not counted as bottles sold. Cart IDs and paid units describe different populations and must not be divided to create conversion rates.

Recommended first merchandising experiment: feature Aventus, Strong with you and Sauvage as three candidates, using actual photography, a clear scent/use-case explanation, genuine product-specific feedback and a direct purchase action. Aventus has the strongest `.com` fully paid unit evidence; Strong with you has the strongest cart interest and observed Indian product-page interest. These are candidates for a test, not established bestseller rankings. The homepage currently uses manually assigned bestseller badges rather than a sales-ranked list.

All four bottles in the table are currently public, INR 799 for 50ml, with sold-out and coming-soon flags false. Physical stock quantities were not available. Confirm fulfillment capacity before promotion.

The Discovery Set is INR 999 for 15 x 3ml and configured as pre-order. It already has an auto-selection option. Test it as a way to reduce scent uncertainty, but show its actual dispatch expectations and measure subsequent full-bottle purchases after delivery and a reasonable trial period. Do not apply a general fast-dispatch promise to a pre-order without fulfillment support.

## Attract relevant Indian browsing

The fresh seven-day Cloudflare query reports 366 successful HTML pageviews from India: 58 identified automation and 308 unidentified. Of the unidentified views, 25 are admin, 48 tracking and 4 owned-order pages. Removing these leaves 231 browsing/checkout pageviews, including 118 mobile. This is not 231 unique people, confirmed humans or new buyers.

Small page-level signals include the homepage (54 unidentified Indian pageviews), Strong with you (15), the under-INR-1,000 guide (12), and the Discovery Set builder (6). Treat these as directions for focused tests, not statistically proven demand. Some popular worldwide content is entirely crawler traffic: the selected Dior Sauvage alternative page had 18 views, all identified automation.

Use Google Search Console separately for India-filtered queries, page clicks, impressions and CTR. Select a few existing pages with actual search exposure, improve the match between the query and the products shown, and connect them directly to relevant purchasable products. Cloudflare cannot supply the search keywords behind this traffic. [Google's Search Console guidance](https://developers.google.com/search/docs/monitor-debug/google-analytics-search-console)

The repository already has `/product-feed.xml`; verify the existing Merchant Center feed's accepted products, availability, original photography and shipping settings before creating anything new. Eligible free listings can display products across Google surfaces; this is an opportunity to check, not a claim that HUME is currently approved or guaranteed exposure. [Google free listings](https://support.google.com/merchants/answer/13889434?hl=en)

## Make acquisition measurable before scaling it

Exact-session enrichment links 7 full `.com` payments to Google, 3 Direct and 3 Other in the 30-day window. The raw order source fields are missing, and 99.2% of the retained viewing IDs have no source association. The Google label does not separate brand search, nonbrand SEO and paid ads. Cloudflare's Free-plan API also denied referral-host access.

For the next campaign, use a distinct tagged link for each source and creative and preserve it through checkout. Standard fields are `utm_source`, `utm_medium` and `utm_campaign`; tags need an analytics system that actually records them. Record a genuine checkout attribution answer when available. [Google campaign tagging](https://support.google.com/analytics/answer/10917952)

Start with one capped acquisition experiment and one product/offer, so its order evidence can be interpreted. Choose the cap from the business's actual product, packaging, shipping, payment, return/RTO and advertising costs. No defensible acquisition-cost budget or profitability claim can be calculated from the current records alone.

## Review unfinished purchases

The `.com` database contains 20 current payment-pending records associated with 18 identifiable contacts over 30 days; 7 records/contacts are in the latest week. These are older than 24 hours at the cutoff. Reconcile retries, payment status and offline settlement before treating them as recoverable orders. They are not a verified abandonment rate or 18 guaranteed lost sales.

Review the genuine unfinished purchases for recurring questions about scent, delivery, payment and price. Use the existing eligible recovery workflow for customers who can appropriately be contacted. No recovery messages were sent in this analysis.

Make payment terms easy to understand before checkout: the configured partial-COD offer is 20% advance, 80% on delivery, a INR 50 fee and eligibility up to INR 1,500. Whether this causes friction is a hypothesis to test, not a finding established by the aggregate data.

## Build repeat business and a weekly owner scorecard

No repeat captured purchasers were observed among the 30 qualifying paying identities using the available website capture history. Missing older capture fields, changed customer identities and offline sales mean this is not a proven 0% retention rate. After delivery, request real product feedback and test a relevant complementary fragrance or discovery-to-bottle recommendation after an appropriate use period.

Review these weekly, with `.com`, `.in` and unknown-domain records separated where necessary:

1. Fully captured orders and their gross order value.
2. Partial-COD advance cash, outstanding COD and delivery/collection outcomes separately.
3. Product-level paid units, current physical stock, contribution after fulfillment and refunds.
4. Average order value alongside contribution, so larger discounted baskets are not automatically called better.
5. Campaign-attributed paid orders, acquisition cost where spend is known, and percentage of payments with a usable source.
6. Pending-payment review outcomes and payment failures.
7. Delivered customers, reviews and subsequent repeat purchases.

Keep browser/product/cart/checkout observations as separate supporting counts until their identity linkage is repaired. Track source completeness as a metric rather than silently labeling Unknown traffic Direct or India.

## Next 14 days

- Days 1-3: reconcile the pending-payment queue; verify physical stock and contribution on the three product candidates; check the mobile path and exact offer/dispatch/payment wording.
- Days 4-7: feature those candidates consistently; improve the existing budget guide and product buying information using genuine evidence; verify Search Console and existing Merchant Center feed status.
- Days 8-14: run one source-tagged, capped acquisition experiment only when checkout attribution can be retained; assess actual paid orders, contribution and questions from prospective buyers. Follow up with delivered customers through the existing eligible workflow.

Cloudflare places all 1,309 weekly server errors in the historical incident on 5 November, approximately 04:30-12:29 IST, with none recorded afterward through this check. Confirm incident handling and monitor stability, but the data does not support describing a continuing outage.

Supporting read-only data: `scratch/analytics-review-20261107/business-growth-cloudflare.json`, `growth-aggregates.json`, `catalog-snapshot.json`, and their adjacent query scripts. These analyses use sampled edge data and incomplete application attribution; they support targeted experiments rather than guarantees of growth.
