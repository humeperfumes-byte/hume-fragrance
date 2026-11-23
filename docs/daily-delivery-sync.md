# Daily delivered-order sync

Cloudflare's `custom-worker.mjs` dispatches `30 3 * * *` to the delivery sync: daily at 09:00 IST. The existing hourly chat-retention schedule is preserved. This schedule becomes active when the updated Worker and wrangler.jsonc are deployed; changing local files alone does not install a production trigger.

The job reads all packed/shipped orders with an assigned `delhivery` or `shiprocket` carrier and a non-empty AWB, paging 100 at a time with at most four carrier requests in parallel. It uses the existing carrier APIs and credentials: DELHIVERY_API_TOKEN (optional DELHIVERY_TRACKING_ENDPOINT), SHIPROCKET_API_EMAIL and SHIPROCKET_API_PASSWORD or SHIPROCKET_API_KEY. Keep these configured as Worker secrets. No new schema or service is needed.

Only explicit current Delivered with an exact matching AWB qualifies. Historical Delivered scans, RTO Delivered, unsuccessful delivery, missing configuration, malformed responses, and provider errors never advance orders. The carrier parser exposes a separate strict confirmation flag; broad tracking-display status normalization alone cannot authorize a write.

A guarded database transaction changes only status to delivered, delivered_at (observation time if absent), tracking_status, tracking_last_checked_at and updated_at, and adds a minimal status audit with actor delivery-sync. Existing shipped_at is preserved. Stage, carrier, AWB and exact updated_at must still match the fetched record. This makes repeated or overlapping runs safe and avoids overwriting admin edits. No payment capture/verification, cancellation, refund, inventory adjustment, reward processing, shipment booking, email, or WhatsApp action runs.

Undelivered orders remain untouched and are checked again the next day. Delivered/cancelled/complete and other stages are not candidates. Per-order failures are isolated. Logs contain aggregate counts only (checked, delivered, unchanged, errors, superseded, incomplete), not customer addresses or API payloads. A 13-minute budget leaves shutdown headroom; incomplete/error runs are flagged in scheduler logs for review.

Validation:
- npm run test:delivery-sync
- npm run test:delivery-sync:integration (temporary database tables only; no business records changed)
- npx tsc --noEmit --pretty false
- npx wrangler deploy --dry-run --outdir .wrangler/delivery-sync-dryrun
