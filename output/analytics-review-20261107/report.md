# HUME traffic quality and buying funnel review

Prepared 7 November 2026 (IST). Scope: measurement and reporting only. No application, analytics configuration, Cloudflare security rule, or database changes were made.

## Period and scope

The Cloudflare analysis covers the `humefragrance.com` zone, excluding Worker subrequests (`requestSource = eyeball`). The 30-day window is 8 October 2026 04:16 to 7 November 2026 04:16 IST; the 7-day and 1-day windows end 7 November 2026 04:18 IST, matching the supplied PDFs. Successful HTML responses (status 200-299) are used as the pageview denominator.

Database activity spans both `.com` and `.in`, local and preview environments, and records without a recoverable hostname. These populations must not be combined with the `.com` Cloudflare denominator to calculate conversion.

## Observed crawler and automation traffic

| Period | HTML pageviews | Cloudflare-verified bots | Other declared automation | Identified automation share | Unidentified |
|---|---:|---:|---:|---:|---:|
| 30 days | 15,310 | 6,210 | 2,680 | 58.1% | 6,420 |
| 7 days | 15,580 | 6,396 | 2,821 | 59.2% | 6,363 |
| 1 day | 8,098 | 2,283 | 2,582 | 60.1% | 3,233 |

Classification is mutually exclusive: a nonempty Cloudflare verified-bot category takes precedence; otherwise an explicitly automation-related user agent is counted as declared automation; the remainder is unidentified. Declared identities can be spoofed. Unidentified is not a measurement of humans, and bot activity is not necessarily malicious.

The final day's largest declared crawler is `QlyzeBot/1.0`, with an estimated 2,384 HTML pageviews (29.4% of all pageviews). Other notable pageview counts include Amazonbot 720, PetalBot 580 and Applebot 214. These individual counts are descriptive and must not be added again to the category totals.

For India specifically, the successful HTML pageview split is:

| Period | India pageviews | Identified automation | Unidentified |
|---|---:|---:|---:|
| 30 days | 270 | 20 | 250 |
| 7 days | 366 | 58 | 308 |
| 1 day | 180 | 23 | 157 |

The last day's India residual is therefore approximately 157 pageviews, not 157 proven people or shoppers. These traffic counts cannot be joined to database purchase records as if they were a shared customer cohort.

Cloudflare also recorded an estimated 47,131 incoming requests in the last day: 6,966 verified-bot requests, 4,881 other declared automation requests and 35,284 unidentified requests. The automation percentage for all requests is 25.1%; this differs from the HTML pageview percentage because assets and APIs generate additional requests. Requests, pageviews and visits are not interchangeable.

## Probing and security activity

Six explicitly selected probe paths accounted for approximately 40 requests in the last day: `/.git/config` (15), `/.env` (12), `/phpinfo.php` (4), `/xmlrpc.php` (4), `/wp-login.php` (4), and `/wp-admin` (1). This is a narrow observed subset, not a count of every possible probe. Probe counts overlap the traffic classifications above and cannot be added to them.

Some probe paths returned HTTP 200. A successful status alone does not establish that a sensitive file or secret was exposed; a generic HTML fallback is one possible explanation. Response bodies were not tested in this reporting task.

The last day contains 56 managed-firewall blocks. Blocks are a separate metric and are not equivalent to the total number of bots or probes.

## Estimation and access limits

Cloudflare reports adaptive sampling. The 30-day HTML query had an average sample interval of approximately 10.33, compared with approximately 1.04 for the weekly and daily HTML queries. All Cloudflare counts above should be read as estimates. This is material when comparing the weekly and monthly exports; small differences are not reliable evidence of growth or loss. The daily live query returned 8,098 views versus the PDF's rounded 8.09k.

The project-local Cloudflare OAuth login permits these GraphQL aggregates. Raw Logpull access returned 403; the zone's Free plan also denied the `botManagementDecision` field and disables the firewall-events dataset. The report therefore does not claim a complete request-level audit or a definitive human count.

## Observable buying activity linked to .com

The database windows below end at 7 November 2026 04:18 IST. A stored ID is included only if it has an explicit `.com` path and no explicit `.in` path during the 30-day observation period; records with a relative path may be included through an exact same-ID match. IDs observed on both domains, records without a recoverable domain association, local/preview activity and identified internal/automation activity are excluded from this table. The remaining browser-like IDs are not certified humans.

| Independently observed stage | 30 days | 7 days | 1 day |
|---|---:|---:|---:|
| Browser-like pageviews | 13,749 | 6,634 | 1,679 |
| Stored IDs with a pageview | 6,049 | 3,355 | 947 |
| Stored IDs viewing a product-page route | 613 | 180 | 27 |
| Stored IDs adding to cart | 143 | 44 | 5 |
| Add-to-cart events | 355 | 116 | 18 |
| Stored IDs with checkout activity | 163 | 53 | 0 |
| Newly created checkout drafts | 82 | 25 | 0 |
| Stored IDs with captured payment on an order created in window | 15 | 8 | 1 |
| Of those, fully paid | 13 | 8 | 1 |
| Of those, partial-COD advance | 2 | 0 | 0 |

**These are independent stage observations, not an ordered funnel.** IDs are stored browser/session identifiers rather than unique humans or standard visit sessions. Checkout activity includes a checkout-page observation or a newly created checkout draft. Draft creation is not every checkout opening. A purchase may complete from a checkout opened in an earlier window; zero new checkout observations in the final day is not proof that nobody checked out. No stage-to-stage conversion rates are reported.

The payment rows in this table describe the cohort of orders **created** in each window, with positive stored captured amounts and a capture timestamp before the report cutoff. They exclude refunded/disputed/cancelled statuses and manual orders. An independent check using the actual `payment_captured_at` event timestamp produces the same `.com`-linked result: 15 captures in 30 days (13 fully paid and 2 COD advances), 8 fully paid captures in 7 days, and 1 fully paid capture in the final day. Counts are deduplicated by order in the independent payment check.

One additional `.com`-linked full external payment was manually recorded in the 30-day window. It is separate from Razorpay captures and is not evidence of a self-service website checkout conversion. Across the entire store, including `.in` and unknown-domain records, there were 30 capture events in 30 days (22 fully paid and 8 COD advances): 15 linked to `.com`, 14 linked to `.in` and 1 with an unknown domain. These all-store totals must not be divided by `.com` traffic.

Payment inclusion uses the present stored cancellation/refund/dispute status. The capture timestamps are bounded by the report cutoff, but historical status exactly at the cutoff cannot be reconstructed from the mutable order table alone. This is a report from current stored records, not an independently reconciled payment-provider ledger.

For the 30-day `.com` cohort, the whole-ID classification excluded 404 pageviews associated with 7 identified internal/admin-associated viewing IDs, and 972 pageviews associated with 551 viewing IDs bearing explicit automation/probe signals. Another 4 pageviews across 2 viewing IDs remained unclassified. These are application-event classifications, not the same population as Cloudflare's edge pageviews. Five explicit `.com` pageviews on mixed-domain IDs were excluded conservatively. Manual/admin-created orders can represent real customer sales; their exclusion from a website-only funnel does not make them tests.

## Country and source coverage

Of the 6,049 remaining 30-day viewing IDs, 5,862 (96.9%) have no stored country association and 6,000 (99.2%) have no stored source association under the report's exact-ID backfill method. Behavioral pageviews have no country column; source on a differently named consent ID cannot safely be transferred to the browsing ID.

Consequently, a complete buying funnel by geographic country or acquisition source is not recoverable from current records. Country backfilled from checkout/order records is an operational/delivery-country association, not verified browser geolocation. Missing values remain Unknown; Singapore is not reassigned to India.

Within the 30-day `.com`-linked paid subset, exact-ID linkage to draft/consent metadata associates 7 fully paid records with Google, 3 with Direct and 3 with Other; the two COD-advance records link to Google 1 and Other 1. **The raw order acquisition-source field is missing on all 30 captured orders across the store.** These source labels are enriched from linked metadata, not independently populated source fields on the orders or proof of first-touch referrers. They do not establish channel conversion rates, organic-versus-paid Google performance, or return on advertising spend. Source and country backfill uses the full 30-day ID history and may include observations outside a shorter reporting window.

## Tracking audit and interpretation limits

1. **The browser-to-purchase identity link is incomplete.** The cart tracker uses local browser/session IDs; opening secure checkout creates a new server session. The owned-checkout component replaces the checkout tracking ID, and no reliable predecessor mapping is stored. A single customer can therefore appear under multiple IDs.
2. **Product-page views require a proxy.** There is no explicit product-view event in the current implementation. Behavioral pageviews whose URL matches `/product/<slug>` can describe observed product-page activity, but this is not equivalent to a validated, dedicated product-view event.
3. **Dashboard visit counts are biased.** The dashboard uses consent-timeline pageviews, which require an allow decision and a prior intent-unlock signal. It does not use the broader behavioral-pageview stream as its denominator.
4. **The dashboard mixes event and session counts.** Displayed add-to-cart totals are events, while some funnel rate calculations use cart-open sessions. These are different actions and denominators.
5. **Country has multiple meanings.** Some cart events store request country, behavioral pageviews have no country column, and checkout/order country can be an operational or delivery-country value. The dashboard additionally maps Singapore to India and defaults some missing countries to India. No such reassignment is appropriate for geographic traffic measurement.
6. **Source attribution is incomplete.** Stored checkout/order acquisition fields are useful when populated, but missing identities and first-touch observations prevent a complete source-level funnel. Missing attribution must not automatically be treated as Direct.
7. **Orders are not all purchases.** Pending payments, manual records, captured full payments, partial COD advances and delivered COD need distinct labels. Server-side capture records are stronger evidence than client-side payment-success events.

Relevant source files: `components/CartAnalyticsTracker.tsx`, `components/SecureCheckoutEntry.tsx`, `components/OwnedCheckout.tsx`, `components/ConsentTimelineTracker.tsx`, `app/api/admin/dashboard/route.ts`, `lib/admin-market.ts`, `lib/admin-data-filters.ts`, and `lib/secure-checkout.ts`.

## Reproducibility

Read-only GraphQL queries, aggregate responses and database query scripts are stored under `scratch/analytics-review-20261107/`. Authentication is loaded locally at execution time; credential values are not included in this report or query artifacts. Database inspection uses read-only transactions and bounded statement timeouts.

Cloudflare evidence: `cf-day.graphql`, `cf-week.graphql`, `cf-month.graphql`, corresponding JSON responses, and `cloudflare-classification.json`.
