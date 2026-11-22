import { config } from "dotenv";
config({ quiet: true });
config({ path: ".env.local", quiet: true });
import postgres from "postgres";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import {
  recommendPerfumes,
  finderNatures,
  finderOccasions,
  canonicalFinderId,
  getFinderProfile,
} from "../lib/perfume-finder";
import type { PerfumeData } from "../data/perfumes";
async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
  try {
    const catalog =
      (await sql`select id,name,visibility,gender,category,category_id as "categoryId",notes,longevity,badges from products where visibility='public'`) as unknown as PerfumeData[];
    const personal = catalog.filter(
      (p) =>
        !/discovery|accessor|diffuser|car.fragrance|rose.water|spaces|scenting|naturals/i.test(
          [p.id, p.categoryId, p.category].join(" "),
        ),
    );
    for (const p of personal)
      assert.ok(
        getFinderProfile(p).reviewed,
        `Missing reviewed profile: ${p.id}`,
      );
    const lines = [
      "# Perfume finder catalog audit",
      "",
      "Read-only audit of the current public catalog. Suitability grades are editorial, based on catalog notes and scent direction; they are not wear-test measurements. Empty results are intentional when no available scent passes both family and occasion minimums.",
      "",
      "| Preference | Scent | Occasion | Recommendations |",
      "|---|---|---|---|",
    ];
    let combinations = 0,
      empty = 0;
    for (const gender of ["Men", "Women"] as const)
      for (const nature of finderNatures)
        for (const occasion of finderOccasions) {
          const matches = recommendPerfumes(catalog, {
            gender,
            nature: nature.id,
            occasion: occasion.id,
          });
          assert.ok(matches.length <= 3);
          assert.equal(
            new Set(matches.map((m) => canonicalFinderId(m.perfume.id))).size,
            matches.length,
          );
          for (const [i, m] of matches.entries()) {
            const profile = getFinderProfile(m.perfume);
            assert.ok(
              (profile.families[nature.id] || 0) >= 3 &&
                profile.occasions[occasion.id] >= 2,
            );
            assert.ok(
              !m.perfume.badges?.soldOut && !m.perfume.badges?.comingSoon,
            );
            assert.ok(Number.isFinite(m.score));
            if (i) assert.ok(matches[i - 1].score >= m.score);
            assert.deepEqual(m.reasons, [nature.label, occasion.label]);
          }
          if (!matches.length) empty++;
          lines.push(
            `| ${gender} | ${nature.label} | ${occasion.label} | ${matches.map((m) => m.perfume.name).join(" · ") || "No close available match"} |`,
          );
          combinations++;
        }
    assert.equal(combinations, 60);
    const fresh = recommendPerfumes(catalog, {
      gender: "Women",
      nature: "fresh",
      occasion: "everyday",
    }).map((m) => m.perfume.id);
    assert.deepEqual(
      new Set(fresh),
      new Set(["acqua-di-gio-profondo", "lv-imagination", "pacific-chill"]),
    );
    for (const gender of ["Men", "Women"] as const)
      for (const nature of ["sweet-sexy", "dark-animalic"] as const)
        assert.equal(
          recommendPerfumes(catalog, { gender, nature, occasion: "gym" })
            .length,
          0,
        );
    const anchors = [
      {
        gender: "Men",
        nature: "sweet-sexy",
        occasion: "date-night",
        ids: ["le-male-elixir", "most-wanted", "stronger-with-you-intensely"],
      },
      {
        gender: "Women",
        nature: "sweet-sexy",
        occasion: "date-night",
        ids: ["black-opium", "althair", "good-girl"],
      },
      {
        gender: "Men",
        nature: "woody",
        occasion: "everyday",
        ids: ["bleu-de-chanel", "terre-de-hermes", "creed-aventus"],
      },
      {
        gender: "Women",
        nature: "floral",
        occasion: "everyday",
        ids: ["flora", "no-5", "libre-intense"],
      },
      {
        gender: "Women",
        nature: "fruity",
        occasion: "date-night",
        ids: ["her", "night-out", "pacific-chill"],
      },
      {
        gender: "Men",
        nature: "dark-animalic",
        occasion: "special-occasions",
        ids: ["ombre-leather", "ombre-nomade", "red-tobacco"],
      },
    ] as const;
    for (const a of anchors)
      assert.deepEqual(
        new Set(
          recommendPerfumes(catalog, a).map((m) =>
            canonicalFinderId(m.perfume.id),
          ),
        ),
        new Set(a.ids),
      );
    lines.splice(
      2,
      0,
      `Reviewed ${new Set(personal.map((p) => canonicalFinderId(p.id))).size} canonical perfumes across ${combinations} combinations; ${empty} combinations have no close available match.`,
      "",
    );
    writeFileSync(
      "docs/design/perfume-finder-audit.md",
      lines.join("\n") + "\n",
    );
    console.log(
      `PASS: all ${combinations} combinations; ${personal.length} public perfume records reviewed; ${empty} honest empty combinations. Matrix: docs/design/perfume-finder-audit.md`,
    );
  } finally {
    await sql.end();
  }
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
