# Magic Checkout pilot

The integration is disabled by default. No live Razorpay account settings, pricing agreements, webhooks, deployments, or customer orders are changed by adding this code.

## Scope

The pilot collects contact and Indian delivery details in Magic Checkout and accepts full online payment. HUME still validates the catalogue, gift and Discovery Set selections, signed welcome rewards, account offers, referral eligibility, and final price before creating an order. Coupons are applied in the HUME bag and frozen; the Magic coupon picker is hidden. Discounts are allocated across provider line items in paise, splitting quantity rows when necessary so their net sum matches the merchandise total exactly. Coins and existing partial-COD orders use Standard Checkout.

**Partial COD inside Magic Checkout is not enabled.** Razorpay must confirm support for our custom integration, a ₹50 surcharge once, the fee-inclusive 20% advance (with HUME's rounding), the remaining delivery balance, and the ₹1,500 pre-fee eligibility limit. A generic `partial_payment` Orders API field is not sufficient evidence of this workflow. The shipping callback deliberately returns `cod: false` until that contract can be implemented and tested.

## Rollout

With the prepaid pilot enabled, the cart's Checkout button opens Magic Checkout directly on the current storefront page. The client creates/reuses an owned checkout session, prepares the payment through the same server-side pricing and order APIs, and opens the hosted SDK without navigating to the HUME checkout page. Dismissal returns to the bag; a reported payment with incomplete verification preserves recovery and blocks another payment. Disabled Magic or coin redemption continues through the standard checkout page. A saved Magic order with a different bag selection requires review through its saved checkout link rather than silently paying the older selection.

Cart-entry validation: 18 automated payment checks, targeted lint, and the isolated Next.js production build passed. At 390×844, browser checks verified direct opening on the shop page, owner-capability forwarding, dismissal/retry, verification-failure recovery, success navigation/cart clearing, preview blocking, and Standard checkout when Magic is disabled. A real Razorpay sandbox purchase also completed through the hosted SDK and demo bank, with server-confirmed capture and delivery data. No live payment was charged.

Dashboard verification on 27 November 2026: the working legacy configuration route is `/app/magic/settings/checkout-setup`; both promotion callback URLs were saved there with auto-fetch disabled and callback secret toggles left disabled. Earlier hosted tests returned HTTP 502 from Razorpay's shipping-options endpoint. After saving `https://magic-test.humefragrance.com/api/magic-checkout/shipping` as the Test Mode shipping callback, the hosted check returned 200 and a full sandbox purchase succeeded. The shipping block is resolved in this retest; the exact cause of the previous callback failure was not confirmed.

Historical diagnosis: the merchant confirmed the dashboard Test Key ID matches the deployed test key. Checkout preferences reported `mode=test`, `platform=native`, and `one_click_checkout=true`. For the earlier test order `order_U59hl1ojqtqOxI`, Fetch Order and a direct HUME callback succeeded while hosted shipping failed with 502. The local support draft at `output/razorpay-magic-shipping-support.txt` is marked resolved after the branded-callback retest and has not been sent. The successful order and capture are recorded in `output/magic-checkout-success.json`.

### Start with separate test credentials

The local, git-ignored `.env.magic-test.local` file is reserved for this test rollout. In Razorpay's main Dashboard, select **Test Mode → Account & Settings → API Keys**. Use the existing test key pair if available, or generate it if none exists. Enter the test key ID in both `RAZORPAY_KEY_ID` and `NEXT_PUBLIC_RAZORPAY_KEY_ID`, and enter its secret in `RAZORPAY_KEY_SECRET`. Enter these in the local file or hosting secret settings, never in chat. Set `DATABASE_URL` to a separate test database, never the production database. Separate webhook, abandonment, checkout-signing and cron secrets were generated locally without being printed.

This file is not automatically used by the existing localhost server. The test build/deployment explicitly uses its values. `RAZORPAY_MAGIC_CHECKOUT_READY=true` enables the environment with matching test keys. Live mode additionally requires `RAZORPAY_MAGIC_CHECKOUT_LIVE_CONFIRMED=true`, which must remain unset until merchant-specific enablement and fees are confirmed. Test approval does not approve live pricing or activation.

The user authorized repurposing the unused Supabase project `yeiypktnvevkbwjocigo` as a disposable test project. Its original public schema is retained as `legacy_before_magic_20261127`; a local data backup is stored under the git-ignored `output/security/magic-test/`. HUME tables were created separately in the new public schema. Only public catalogue data was copied from HUME Fragrance; customer records, existing HUME orders and live credentials were not copied. The test Hyperdrive has query caching disabled and targets this approved test project.

The stable deployment target is `hume-fragrance-magic-test.humeperfumes.workers.dev`. Its isolated build is under git-ignored `output/magic-test-workspace`, with no production storefront routes or scheduled jobs. `magic-test.humefragrance.com` is a separate test callback alias attached to this same Worker; its shipping POST was verified over HTTPS. Its Worker entry point rejects non-test Razorpay credentials and adds noindex headers. The earlier temporary Tunnel hostname has expired and must not be used in the Razorpay dashboard.

The test Worker is deployed. The full isolated Next.js build and TypeScript check passed (the pre-existing unrelated audit script is excluded from the test build). Eighteen targeted tests passed. Against the deployed Worker, real Razorpay test-order creation, retries, shipping serviceability, promotions, authenticated/deduplicated abandonment imports, admin authorization, forged signatures, invalid webhooks and unpaid-fulfillment protection passed. After saving the branded shipping callback in the Test Mode dashboard, the hosted shipping-options endpoint returned 200 and accepted PIN 208001. A real sandbox purchase for ₹799 completed; Fetch Payment and the test database both report captured, with matching dummy contact and complete verified delivery address. The shop moved to its confirmed order and cleared bag/recovery. Returning-customer prefills and actual provider-delivered webhook events remain unverified. No live payment was collected. The original six legacy orders remain in the archive schema.

`keep_names=false` is required in Wrangler to avoid the documented OpenNext/next-themes inline-script serialization issue. The test deployment uses it, and the source production configuration contains the same fix for a future reviewed deployment. No live Worker was redeployed. Complete callback URLs and the separate test webhook secrets are in the ignored local file `output/security/magic-test/razorpay-dashboard-setup.txt`; do not commit or publish that file.

For a localhost layout preview before merchant setup, set `HUME_MAGIC_CHECKOUT_PREVIEW=true` in `.env.local` and run the development server. Only development requests on `localhost`, `127.0.0.1` or `[::1]` receive this override. It does not update the shared admin setting. The UI labels the preview and both the payment button and Magic start endpoint block payment creation. Set the flag to `false` before test-mode acceptance. This preview cannot display Razorpay's hosted popup without merchant enablement.

1. Obtain written merchant-specific fees and custom-site enablement from Razorpay, including charges for partial COD, recovery data and optional protection. Do not infer a 4% rate or free inclusion from standard gateway pricing.
2. Use the separate test deployment with matching test gateway keys. `RAZORPAY_MAGIC_CHECKOUT_MODE` defaults to `test`. For the reviewed live rollout only, explicitly set `live` and `RAZORPAY_MAGIC_CHECKOUT_LIVE_CONFIRMED=true` after feature/fee confirmation. Key prefixes must match the environment.
3. In Razorpay, select **Custom E-Commerce Platform**. Configure callbacks on the deployment's HTTPS origin:
   - Shipping: `/api/magic-checkout/shipping`
   - Get promotions: `/api/magic-checkout/promotions`
   - Apply promotions: `/api/magic-checkout/promotions/apply`
   - Payments: retain `/api/razorpay/webhook` and its existing signature secret and events.
4. For abandonment delivery, generate a **separate** random secret of at least 32 characters and set `RAZORPAY_MAGIC_ABANDONED_SECRET`. Configure `/api/magic-checkout/abandoned?key=<secret>` as the URL. This custom payload has no documented standard Razorpay signature; requests require this secret (or `x-hume-magic-secret`). Use a unique key per merchant/environment. Redact this query parameter from proxy/access logs. Do not reuse the API secret or payment-webhook secret.
5. Save **Admin → Settings → Magic Checkout → Prepaid pilot** on the test deployment. Without readiness and matching credentials the setting cannot be enabled. The public setting also fails closed.
6. Verify new and recognised customers, missing optional email, Indian address selection, shipping below/above threshold, discounts, welcome rewards, referrals, gifts, Discovery Sets and kit descriptions. Confirm disabling provider-side automatic promotions prevents unexpected totals. Verify the gateway returns the required notes, receipt, shipping fee and customer address on Fetch Order.
7. Exercise dismiss/retry, page refresh, double clicks, failed/authorized/captured payments, lost client callbacks, signed webhooks, cron reconciliation, mismatched amounts and duplicate captures. Confirm admin receives verified contact/address data and no order ships before full payment and a complete address.
8. For abandonment, compare the **actual custom-platform payload** with the schema in `lib/magic-checkout.ts`. Check event timing, field presence, optional email, marketing consent and separate lead records. Do not assume the Shopify sample guarantees every field. The Shopify-only browsing/cart features are outside this integration.
9. After successful test-mode acceptance and review of costs, configure live mode and enable the admin switch on a limited rollout. Compare completion rates, errors, totals and bank settlements before expanding.

## Payment and retry protections

Magic uses the existing secure checkout owner cookie, capability token, canonical quote, advisory locks, provider-creation claims, receipt recovery, frozen amount and reconciliation. Standard and Magic cannot both create provider requests for the same saved order. Both SDKs assign `window.Razorpay`; the loader serializes script loading and caches each constructor independently.

The server fetches the Razorpay order using server credentials and checks the local order ID in notes, receipt, provider ID, currency, amount, shipping fee, zero COD fee and complete delivery address before recording a capture. The same address check runs for client verification, signed payment webhooks and reconciliation. The server does not trust client-supplied customer details as proof of a Magic address. Replayed captures do not replace an already paid address. Active Magic totals/payment mode are locked against admin changes, and fulfillment requires full recorded capture plus a complete address.

The cart Checkout button opens Magic directly on the storefront, using an owned server session and frozen server prices. SDK failures return to the original delivery form automatically. For an error inside the hosted window, close Magic and choose **Use HUME checkout** in the cart. The original form is selected with `?checkout=standard`; the query parameter alone cannot change an existing payment request.

`POST /api/magic-checkout/fallback` checks ownership, origin, provider order and payment states before converting an unpaid Magic request to Standard on the same HUME order. It retains previous provider references for late-capture reconciliation and requires a complete delivery address before creating a Standard request. Created, authorized, processing, captured or uncertain attempts block switching. A lost success callback also blocks another payment; resuming an already recorded payment returns its existing confirmation. Disabling Magic affects new checkouts while existing requests retain their verification path.

Eighteen targeted payment tests and the isolated full Next.js build pass. Mobile browser checks cover direct-cart launch, retries, dismissal, paid recovery and restoring the real original form when SDK loading fails. On the deployed test Worker, a real unpaid Magic provider order was safely converted, the original form accepted dummy delivery details, and Standard payment preparation returned a different test provider order for the unchanged ₹799 total. Only the payment SDK was simulated in that fallback check; no fallback payment was captured. A separate real Magic sandbox capture succeeded. The timed welcome offer is suppressed while the cart is open and once payment recovery exists, so it cannot interrupt the payment window.

## Abandonment data

Authenticated callbacks import bounded customer/cart fields into separate `checkout_drafts` records, identified by a hash of the external cart/session token. They do not overwrite an owned or paid order, open a remote recovery URL, create a payable order, or send messages. Repeated deliveries update the same new lead. Imported totals are marked unverified, and absent marketing consent is recorded as `not_provided`, never inferred. The existing admin checkout recovery view can read these drafts; broad site browsing analytics remain HUME's own collection.

## Rollback

Turn off the admin Magic Checkout switch to stop selecting Magic for new orders. Keep payment verification, Fetch Order access, existing payment webhooks and reconciliation available for outstanding Magic orders. Do not delete attempts, replace provider references, or automatically switch an unresolved Magic order to another payment mode.

## References

- https://razorpay.com/docs/payments/magic-checkout/web
- https://razorpay.com/docs/payments/magic-checkout/abandoned-cart
- https://razorpay.com/docs/payments/magic-checkout/abandoned-sessions
- https://razorpay.com/docs/payments/magic-checkout/shopify/features
