import test from "node:test";
import assert from "node:assert/strict";
import { perfumes, type PerfumeData } from "../data/perfumes";
import {
  emptyFinderAnswers,
  finderFamilyScore,
  recommendPerfumes,
  type FinderAnswers,
} from "../lib/perfume-finder";
import { quizEventSchema, QUIZ_VERSION } from "../lib/quiz-analytics";
import { randomUUID } from "node:crypto";
const product = (
  id: string,
  extra: Partial<PerfumeData> = {},
): PerfumeData => ({
  ...perfumes[0],
  id,
  name: id,
  visibility: "public",
  gender: "Men",
  badges: {},
  notes: { top: [], heart: [], base: [] },
  category: "Fresh",
  categoryId: "fresh",
  longevity: {
    season: [],
    occasion: ["Date Night"],
    sillage: "Moderate",
    duration: "Varies",
  },
  ...extra,
});
const answers = (extra: Partial<FinderAnswers> = {}): FinderAnswers => ({
  ...emptyFinderAnswers,
  gender: "Men",
  nature: "woody",
  occasion: "date-night",
  ...extra,
});
test("curated nature overlaps preserve the requested fragrance directions", () => {
  assert.equal(finderFamilyScore(product("pacific-chill"), "fruity"), 4);
  assert.equal(finderFamilyScore(product("creed-aventus"), "woody"), 4);
  assert.equal(finderFamilyScore(product("bleu-de-chanel"), "woody"), 4);
  for (const id of [
    "most-wanted",
    "le-male-elixir",
    "stronger-with-you-intensely",
    "lattafa-khamrah-qahwa-100ml",
  ])
    assert.equal(finderFamilyScore(product(id), "sweet-sexy"), 4);
  for (const id of ["ombre-leather", "ombre-nomade", "tobacco-vanille"])
    assert.equal(finderFamilyScore(product(id), "dark-animalic"), 4);
});
test("recommendations prefer audience while respecting availability and perfume-only eligibility", () => {
  const good = product("bleu-de-chanel"),
    unisex = product("oud-wood", { gender: "Unisex" });
  const result = recommendPerfumes(
    [
      good,
      unisex,
      product("private", { visibility: "seo_only", category: "Woody" }),
      product("sold", { category: "Woody", badges: { soldOut: true } }),
      product("soon", { category: "Woody", badges: { comingSoon: true } }),
      product("wrong-gender", { gender: "Women", category: "Woody" }),
      product("hume-discovery-set", { category: "Woody" }),
      product("home", { category: "Spaces" }),
    ],
    answers(),
    10,
  );
  assert.deepEqual(
    new Set(result.map((r) => r.perfume.id)),
    new Set(["bleu-de-chanel", "oud-wood", "wrong-gender"]),
  );
});
test("recommendations rank scent nature and occasion without ingredient preferences", () => {
  const woods = recommendPerfumes(
    [product("tom-ford-oud-wood"), product("oud-wood")],
    answers(),
  );
  assert.equal(woods.length, 1);
  assert.equal(woods[0].perfume.id, "oud-wood");
  const first = product("stronger-with-you-intensely", {
    longevity: {
      duration: "Varies",
      season: [],
      sillage: "Moderate",
      occasion: ["Office"],
    },
  });
  const second = product("most-wanted");
  const result = recommendPerfumes(
    [first, second],
    answers({ nature: "sweet-sexy" }),
  );
  assert.equal(result[0].perfume.id, "most-wanted");
  assert.ok(result[0].reasons.includes("Date & Night Out"));
  const withObsoleteInput = {
    ...answers({ nature: "sweet-sexy" }),
    notes: ["coffee"],
  };
  assert.deepEqual(
    recommendPerfumes([first, second], withObsoleteInput),
    result,
  );
});
test("unavailable choices return an honest empty state instead of unrelated products", () => {
  assert.deepEqual(recommendPerfumes([product("fresh-only")], answers()), []);
});
test("photo quiz validates multi-note selections and preserves original quiz events", () => {
  const base = {
    attempt: randomUUID(),
    sequence: 1,
    action: "answer",
    step: 3,
    question: "notes",
    version: "pick-perfume-v2",
    answer: "Vanilla & tonka",
    answers: ["Vanilla & tonka", "Coffee & spice"],
    imageId: "sweet.webp",
    position: 1,
  };
  assert.equal(quizEventSchema.safeParse(base).success, true);
  assert.equal(
    quizEventSchema.safeParse({ ...base, answers: ["private text"] }).success,
    false,
  );
  assert.equal(
    quizEventSchema.safeParse({
      ...base,
      answers: ["Vanilla & tonka", "Vanilla & tonka"],
    }).success,
    false,
  );
  assert.equal(
    quizEventSchema.safeParse({ ...base, version: "scent-quiz-v1" }).success,
    false,
  );
  assert.equal(
    quizEventSchema.safeParse({
      version: "scent-quiz-v1",
      attempt: randomUUID(),
      sequence: 1,
      action: "answer",
      step: 2,
      question: "vibe",
      answer: "Fresh",
    }).success,
    true,
  );
});

test("current quiz has three stages and rejects ingredient answers", () => {
  const base = {
    version: QUIZ_VERSION,
    attempt: randomUUID(),
    sequence: 1,
    action: "answer",
    step: 3,
    question: "occasion",
    answer: "Everyday & Office",
  };
  assert.equal(quizEventSchema.safeParse(base).success, true);
  assert.equal(
    quizEventSchema.safeParse({
      ...base,
      question: "notes",
      answer: "Vanilla & tonka",
      answers: ["Vanilla & tonka"],
    }).success,
    false,
  );
  assert.equal(quizEventSchema.safeParse({ ...base, step: 4 }).success, false);
});
import { finderOccasions } from "../lib/perfume-finder";
import { stepsForQuiz } from "../lib/quiz-analytics";
test("five current occasions are validated while historical options remain readable", () => {
  assert.deepEqual(
    finderOccasions.map((o) => o.label),
    [
      "Everyday & Office",
      "School & College",
      "Date & Night Out",
      "Party & Special Occasions",
      "Gym & Sports",
    ],
  );
  for (const option of finderOccasions)
    assert.equal(
      quizEventSchema.safeParse({
        version: QUIZ_VERSION,
        attempt: randomUUID(),
        sequence: 1,
        action: "answer",
        step: 3,
        question: "occasion",
        answer: option.label,
      }).success,
      true,
    );
  assert.ok(
    stepsForQuiz("pick-perfume-v3")[2].options.includes("Office" as never),
  );
  assert.equal(
    quizEventSchema.safeParse({
      version: QUIZ_VERSION,
      attempt: randomUUID(),
      sequence: 1,
      action: "answer",
      step: 3,
      question: "occasion",
      answer: "Travel & Holidays",
    }).success,
    false,
  );
});
test("reviewed context excludes heavy gourmands from sports despite misleading tags", () => {
  const heavy = product("stronger-with-you-intensely", {
    longevity: {
      duration: "Varies",
      sillage: "Moderate",
      season: [],
      occasion: ["Gym", "Casual"],
    },
  });
  assert.deepEqual(
    recommendPerfumes(
      [heavy],
      answers({ nature: "sweet-sexy", occasion: "gym" }),
    ),
    [],
  );
  const active = product("new-active", {
    longevity: {
      duration: "Varies",
      sillage: "Moderate",
      season: [],
      occasion: ["Gym-Sports", "Casual"],
    },
  });
  assert.equal(
    recommendPerfumes(
      [active],
      answers({ nature: "fresh", occasion: "gym" }),
    )[0].perfume.id,
    active.id,
  );
});
test("canonical stock cannot be bypassed by an available alias", () => {
  assert.deepEqual(
    recommendPerfumes(
      [
        product("tom-ford-oud-wood"),
        product("oud-wood", { badges: { soldOut: true } }),
      ],
      answers(),
    ),
    [],
  );
});
test("women fresh everyday includes the shared fresh profiles despite catalog Men labels", () => {
  const daily = {
    season: [],
    occasion: ["Daily Wear", "Office"],
    sillage: "Moderate",
    duration: "Varies",
  };
  const catalog = [
    product("lv-imagination", { gender: "Men", longevity: daily }),
    product("acqua-di-gio-profondo", { gender: "Men", longevity: daily }),
    product("pacific-chill", { gender: "Unisex", longevity: daily }),
    product("floral-trace", {
      gender: "Women",
      category: "Floral",
      notes: {
        top: ["Bergamot"],
        heart: ["Lavender", "Jasmine"],
        base: ["Vanilla"],
      },
      longevity: daily,
    }),
  ];
  const matches = recommendPerfumes(
    catalog,
    answers({ gender: "Women", nature: "fresh", occasion: "everyday" }),
  );
  assert.deepEqual(
    new Set(matches.map((m) => m.perfume.id)),
    new Set(["lv-imagination", "acqua-di-gio-profondo", "pacific-chill"]),
  );
  assert.equal(catalog[0].gender, "Men");
});
test("shared profiles still respect stock and selected scent family", () => {
  const matches = recommendPerfumes(
    [
      product("lv-imagination", { badges: { soldOut: true } }),
      product("acqua-di-gio-profondo", { badges: { comingSoon: true } }),
      product("pacific-chill", { visibility: "seo_only" }),
    ],
    answers({ gender: "Women", nature: "fresh", occasion: "everyday" }),
  );
  assert.equal(matches.length, 0);
  assert.equal(
    recommendPerfumes(
      [
        product("black-opium", {
          gender: "Women",
          category: "Vanilla Coffee",
          notes: {
            top: ["Pear"],
            heart: ["Coffee"],
            base: ["Cedar", "Cashmere Wood"],
          },
        }),
      ],
      answers({ gender: "Women", nature: "woody" }),
    ).length,
    0,
  );
});
test("known sweet and floral profiles are not recast as fresh from incidental aromatic notes", () => {
  assert.equal(
    finderFamilyScore(
      product("goddess", {
        category: "Vanilla / Aromatic / Gourmand",
        gender: "Women",
        notes: { top: ["Lavender"], heart: ["Vanilla"], base: ["Vanilla"] },
      }),
      "fresh",
    ),
    0,
  );
  assert.equal(
    finderFamilyScore(
      product("libre-intense", {
        category: "Floral Vanilla",
        gender: "Women",
        notes: { top: ["Bergamot"], heart: ["Lavender"], base: ["Vanilla"] },
      }),
      "fresh",
    ),
    0,
  );
});
