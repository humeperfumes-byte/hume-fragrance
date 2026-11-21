# HUME in Motion

ImageKit is used only by `/admin/motion`, `/api/admin/motion/*`, and the HUME in Motion homepage gallery. Existing images, product uploads, blog media, and Cloudinary routes remain unchanged.

## Setup

1. Set `IMAGEKIT_PUBLIC_KEY` and `IMAGEKIT_PRIVATE_KEY` in `.env` locally and in the deployment's server secrets. `IMAGEKIT_URL_ENDPOINT` is optional; normal ImageKit URLs returned by the authenticated file API work without it. Set it only when using a custom delivery endpoint. Standard ImageKit URLs remain valid even if an older endpoint setting is present. Never use a `NEXT_PUBLIC_` private key.
2. Run `npm run db:setup-motion` against the intended database. This creates the independent `motion_media` table without modifying existing media.
3. Restart the server and open `/admin/motion`.

## Publishing

Select one or multiple images (up to 25 MB each) or videos (up to 100 MB each). Each queued file has a preview, editable title/caption, visibility checkbox, and progress. Enable **Show selected uploads in HUME live feed** to mark the batch, or change individual checkboxes. Files upload sequentially; one failed file does not stop the others. Retry pending files to reuse existing ImageKit file IDs after failed gallery saves; completed files are skipped. Uploads are hidden by default. Saved media appears in compact cards with small thumbnails, visibility controls, ordering arrows, and collapsible title/caption/cover editing. Hiding an asset does not delete its ImageKit file. Upload an image with visibility off and copy its URL to use it as a video's cover.

Only uploaded, marked items appear in the live feed. An empty library, hidden items, or an unavailable gallery API leaves the section hidden. Changes appear on the next homepage load. All local dummy images and default films have been removed from the feed.

## Delivery

Uploads go directly from the authenticated admin's browser to ImageKit using a server-generated, short-lived signature. The private key stays on the server. Before persisting a file, the server verifies its file ID, media type, `/hume-motion/` folder, and HTTPS ImageKit delivery URL (or optional configured endpoint) against ImageKit's file details API. Failed database saves can be retried without re-uploading while the admin page remains open.

The gallery uses responsive image sizes, compressed 640px video previews, lazy image loading, and a single active preview video. Fullscreen playback uses a 960px video variant. Images and videos move through a tilted oval formation. Automatic movement pauses during hover, drag, focus, or fullscreen viewing. A pause button is provided. Reduced-motion, data-saving, and slow connections disable automatic movement and preview playback. Videos pause offscreen and when the page is hidden.

ImageKit's bandwidth and transformation allowances still apply. Prefer short compressed MP4 uploads; the gallery does not make the service unlimited. No paid plan, account creation, credential provisioning, or deployment is performed by this implementation.

Reference: https://imagekit.io/docs/integration/javascript and https://imagekit.io/docs/video-optimization

Webhooks are not needed for this admin upload workflow. The admin saves completed upload responses directly. Add signed webhooks only when implementing asynchronous encoding status or synchronization of changes made in the ImageKit dashboard.

## Checks

Run `npm run test:motion` for ImageKit validation, delivery transforms, batch failure isolation, ordering, and safe retry checks. Run `npm run test:admin-session` for session authentication and timeout checks.
