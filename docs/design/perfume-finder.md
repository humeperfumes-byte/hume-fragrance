# Find Your Perfume

Current version: pick-perfume-v5. Public URL: /scent-quiz.

Three photo stages: Men/Women → six scent families → five occasions → up to three available recommendations. No ingredient-preference question. The viewport layout and compact header keep the chooser on one screen on phones and desktop.

Every current public perfume has a reviewed profile in lib/perfume-finder-profiles.ts, based on its catalog note pyramid and scent direction. Profiles grade overlapping scent families, suitability for both audience preferences, and each of the five occasions from 0–4. These are editorial suitability grades, not measured performance or wear-test scores.

Candidates require a family grade of at least 3 and an occasion grade of at least 2. Ranking weights are scent family 50%, occasion 30%, audience preference 20%. Gender guides ranking without excluding suitable shared fragrances because of merchandising labels. Incidental citrus or wood base notes do not turn an unrelated fragrance into a primary fresh or woody recommendation.

Private, sold-out, coming-soon and non-perfume products are excluded. Canonical IDs deduplicate aliases, and an available alias cannot bypass a sold-out canonical product. Results never pad to three with irrelevant scents. Empty combinations offer a change of occasion or scent family. New products use conservative category/explicit occasion fallback until reviewed; the catalog audit fails if a public perfume lacks a reviewed profile.

All 60 combinations (2 audience preferences × 6 families × 5 occasions) are audited against the live public catalog. See [the full recommendation matrix](perfume-finder-audit.md). Regression anchors cover fresh daytime, floral daytime, fruity evenings, sweet evenings, woody workwear and dark party scents.

Quiz analytics records v5 separately from previous matching, while v1–v4 definitions remain readable in historical reports. Collection and retention use the existing global admin controls.

Checks: npm run test:perfume-finder; npm run test:perfume-finder:catalog; npm run test:quiz-analytics:integration.
