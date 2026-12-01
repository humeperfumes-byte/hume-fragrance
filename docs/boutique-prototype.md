# Standalone boutique prototype

Route: `/boutique`. No homepage or navigation link is added. The page is marked `noindex`.

Start the existing application with `npm run dev`, then open `http://localhost:3002/boutique`.

## Scope

- Three.js via React Three Fiber / Drei, with GSAP camera and bottle motion.
- Fixed eye position; horizontal and limited vertical look, category focus via rotation and field-of-view zoom.
- Left: Fresh, Floral. Middle: Woody, Spicy, Sweet / Sexy. Right: Dark / Oud, Gourmand.
- 28 clearly marked fixture products, four on each shelf. Product details contain top, heart and base notes, demo prices, and quantity selection.
- Local prototype bag with add, update, remove, subtotal, reload persistence, and tab synchronization. Storage key: `hume:boutique-prototype:cart:v1`. No live catalog, shop cart, checkout, payment, or order calls.
- Mouse/touch drag, hover names, category navigation, zoom/reset controls, keyboard camera controls, reduced-motion support, and Radix dialogs with focus management.
- Text bottle browser works independently of WebGL. A failed or lost 3D context shows a retryable fallback.
- Render on demand, capped pixel density, static environment lighting generated locally, and simpler shadows on small screens. No external model, font, or environment downloads are needed by the scene.
- Live cart/reward providers, promotional overlays, and site-wide tracking are bypassed on this route only. Other routes retain their existing providers.

## Files and next iteration

`components/boutique/catalog.ts` owns prototype fixtures and shelf placement; `BoutiqueArchitecture.tsx` owns the ivory cabinetry, original extruded gold HUME wordmark, procedural plaster/marble finishes, and olive tree; `BoutiqueScene.tsx` owns shelf lighting, bottles, and camera; `prototype-cart.ts` owns pure bag operations; `BoutiquePrototype.tsx` owns UI; `boutique.module.css` owns the visual treatment.

The visual direction follows the supplied reference: continuous ivory display frames, warm concealed shelf strips, champagne metal details, cream plaster, pale marble tile, and HUME Fragrance branding. Existing seven-family placement and shopping interactions are retained. All architecture, letter geometry, and surface maps are generated locally; no reference photograph is used as an interactive background.

Replace procedural bottles and architecture with authored GLB assets and baked textures after the interactions and proportions are approved. Keep the same category IDs and product-selection callbacks. Real catalog/cart integration is a separate future change.

## Validation

Run `node --import tsx --test tests/boutique-prototype.test.ts` for room and cart invariants. Run `npx tsc --noEmit --incremental false` for project type checking.

Browser checks should cover each category, drag versus click, bottle hover/selection, bag quantity/subtotal/removal, refresh persistence, keyboard focus and Escape, portrait/landscape layouts, reduced motion, and WebGL failure. Device performance targets require testing on actual mobile hardware; desktop emulation alone does not establish mobile GPU performance.

Verified during implementation: all six Node tests pass, the prototype and its imported dependencies pass the scoped check in `output/playwright/boutique-tsconfig.json`, and browser checks pass for all seven categories, actual 3D bottle selection/hover, drag without accidental selection, keyboard look, reduced motion, cart edits and persistence, zero live API calls, WebGL loss/retry, touch drag, mobile product/cart sheets, and portrait/landscape layouts. Screenshots and repeatable browser-check snippets are in `output/playwright/`.

The full-project type check is blocked by an existing incompatible row cast in `scripts/audit-discovery-options.ts:2`. This unrelated script was left unchanged. React Three Fiber emits a non-blocking `THREE.Clock` deprecation warning with the current Three.js release.
