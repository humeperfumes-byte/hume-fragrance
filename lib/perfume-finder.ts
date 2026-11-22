import type { PerfumeData } from "@/data/perfumes";
import {
  finderProfiles,
  type FinderProfile,
} from "@/lib/perfume-finder-profiles";
import { PRODUCT_ID_ALIASES } from "@/lib/product-route-aliases";
export type FinderGender = "Men" | "Women";
export type FinderNature =
  "fresh" | "floral" | "fruity" | "sweet-sexy" | "woody" | "dark-animalic";
const image = (name: string) => `/images/perfume-finder/${name}.webp`;
export const finderNotes = {
  citrus: {
    label: "Citrus",
    image: image("fresh"),
    terms: [
      "bergamot",
      "lemon",
      "citron",
      "grapefruit",
      "mandarin",
      "orange",
      "yuzu",
      "citrus",
    ],
  },
  blue: {
    label: "Blue & aromatic",
    image: image("blue"),
    terms: ["lavender", "sage", "ambroxan", "juniper", "mint", "rosemary"],
  },
  aquatic: {
    label: "Aquatic",
    image: image("aquatic"),
    terms: ["marine", "mineral", "aquatic", "sea", "water", "ambergris"],
  },
  jasmine: {
    label: "White flowers",
    image: image("floral"),
    terms: ["jasmine", "tuberose", "orange blossom", "neroli", "ylang"],
  },
  rose: {
    label: "Rose",
    image: image("rose"),
    terms: ["rose", "geranium", "peony"],
  },
  lavender: { label: "Lavender", image: image("blue"), terms: ["lavender"] },
  pineapple: {
    label: "Pineapple",
    image: image("fruity"),
    terms: ["pineapple"],
  },
  peach: {
    label: "Peach & juicy fruit",
    image: image("peach"),
    terms: [
      "peach",
      "pear",
      "apple",
      "plum",
      "dragon fruit",
      "pomegranate",
      "apricot",
    ],
  },
  berries: {
    label: "Berries",
    image: image("berries"),
    terms: ["berries", "berry", "blackcurrant", "black currant", "raspberry"],
  },
  vanilla: {
    label: "Vanilla & tonka",
    image: image("sweet"),
    terms: [
      "vanilla",
      "tonka",
      "benzoin",
      "praline",
      "toffee",
      "caramel",
      "honey",
    ],
  },
  coffee: {
    label: "Coffee & spice",
    image: image("coffee"),
    terms: ["coffee", "cinnamon", "cardamom", "nutmeg", "ginger", "pepper"],
  },
  amber: {
    label: "Warm amber",
    image: image("amber"),
    terms: ["amber", "labdanum", "benzoin", "cognac", "resin"],
  },
  cedar: {
    label: "Cedar & sandalwood",
    image: image("woody"),
    terms: ["cedar", "sandalwood", "vetiver", "woods", "wood", "birch", "oak"],
  },
  oud: { label: "Oud", image: image("oud"), terms: ["oud", "agarwood"] },
  iris: {
    label: "Iris & soft woods",
    image: image("floral"),
    terms: ["iris", "orris", "violet", "cashmere", "musk"],
  },
  leather: {
    label: "Leather & smoke",
    image: image("dark"),
    terms: ["leather", "suede", "incense", "smoke", "frankincense", "myrrh"],
  },
  tobacco: { label: "Tobacco", image: image("tobacco"), terms: ["tobacco"] },
} as const;
export type FinderNote = keyof typeof finderNotes;
export const finderNatures: {
  id: FinderNature;
  label: string;
  caption: string;
  image: string;
  notes: FinderNote[];
}[] = [
  {
    id: "fresh",
    label: "Fresh",
    caption: "Citrus · Blue · Aquatic",
    image: image("fresh"),
    notes: ["citrus", "blue", "aquatic"],
  },
  {
    id: "floral",
    label: "Floral",
    caption: "White flowers · Rose · Lavender",
    image: image("floral"),
    notes: ["jasmine", "rose", "lavender"],
  },
  {
    id: "fruity",
    label: "Fruity",
    caption: "Pineapple · Peach · Berries",
    image: image("fruity"),
    notes: ["pineapple", "peach", "berries"],
  },
  {
    id: "sweet-sexy",
    label: "Sweet & Sexy",
    caption: "Vanilla · Coffee · Amber",
    image: image("sweet"),
    notes: ["vanilla", "coffee", "amber"],
  },
  {
    id: "woody",
    label: "Woody",
    caption: "Cedar · Oud · Iris",
    image: image("woody"),
    notes: ["cedar", "oud", "iris"],
  },
  {
    id: "dark-animalic",
    label: "Dark & Animalic",
    caption: "Leather · Oud · Tobacco",
    image: image("dark"),
    notes: ["leather", "oud", "tobacco"],
  },
];
export const finderOccasions = [
  {
    id: "everyday",
    label: "Everyday & Office",
    image: "/images/occasions/home/editorial/office-daily.webp",
    terms: ["daily", "office", "business", "meeting", "casual", "daytime"],
  },
  {
    id: "college",
    label: "School & College",
    image: "/images/occasions/home/editorial/college-school.webp",
    terms: [
      "school",
      "college",
      "campus",
      "university",
      "casual",
      "daily",
      "daytime",
    ],
  },
  {
    id: "date-night",
    label: "Date & Night Out",
    image: "/images/occasions/home/editorial/date-night.webp",
    terms: ["date", "evening", "night out", "night-out"],
  },
  {
    id: "special-occasions",
    label: "Party & Special Occasions",
    image: "/images/occasions/home/editorial/night-out.webp",
    terms: [
      "party",
      "special",
      "events",
      "celebration",
      "wedding",
      "festive",
      "formal",
    ],
  },
  {
    id: "gym",
    label: "Gym & Sports",
    image: "/images/occasions/home/editorial/gym-sports.webp",
    terms: ["gym", "sport", "workout", "fitness", "active"],
  },
] as const;
export type FinderOccasion = (typeof finderOccasions)[number]["id"];
export type FinderAnswers = {
  gender: FinderGender | null;
  nature: FinderNature | null;
  occasion: FinderOccasion | null;
};
export const emptyFinderAnswers: FinderAnswers = {
  gender: null,
  nature: null,
  occasion: null,
};
export function canonicalFinderId(id: string) {
  return PRODUCT_ID_ALIASES[id] || id;
}
export function getFinderProfile(
  p: PerfumeData,
): FinderProfile & { reviewed: boolean } {
  const reviewed = finderProfiles[canonicalFinderId(p.id)];
  if (reviewed) return { ...reviewed, reviewed: true };
  // Conservative fallback for new catalog entries; the catalog audit flags these for review.
  const category = p.category.toLowerCase();
  const patterns: Record<FinderNature, RegExp> = {
    fresh: /\b(fresh|aquatic|citrus|marine)\b/,
    floral: /\bfloral\b/,
    fruity: /\bfruity\b/,
    "sweet-sexy": /\b(sweet|gourmand|vanilla)\b/,
    woody: /\b(woody|woods|oud)\b/,
    "dark-animalic": /\b(leather|oud|tobacco|smoky|oriental)\b/,
  };
  const families: FinderProfile["families"] = {};
  for (const [key, pattern] of Object.entries(patterns))
    if (pattern.test(category)) families[key as FinderNature] = 3.25;
  const tags = p.longevity.occasion.map((t) =>
    t
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim(),
  );
  const has = (terms: string[]) =>
    tags.some((tag) => terms.some((term) => tag.includes(term)));
  const occasions: FinderProfile["occasions"] = {
    everyday: has(["office", "business", "meeting"])
      ? 3.5
      : has(["daily", "daytime", "casual"])
        ? 3
        : 0,
    college: has(["school", "college", "campus", "university"])
      ? 4
      : has(["casual", "daytime"])
        ? 3
        : has(["daily", "office"])
          ? 2.5
          : 0,
    "date-night": has(["date"])
      ? 4
      : has(["night out"])
        ? 3.5
        : has(["evening"])
          ? 3
          : 0,
    "special-occasions": has([
      "party",
      "special",
      "celebration",
      "wedding",
      "festiv",
      "events",
    ])
      ? 4
      : has(["formal"])
        ? 3
        : has(["evening"])
          ? 2.5
          : 0,
    gym:
      has(["gym", "sport", "workout", "fitness"]) &&
      !families["dark-animalic"] &&
      !families["sweet-sexy"]
        ? 4
        : 0,
  };
  return {
    reviewed: false,
    families,
    occasions,
    audience: {
      Men: p.gender === "Women" ? 1 : 4,
      Women: p.gender === "Men" ? 1 : 4,
    },
    rationale:
      "Conservative category and explicit occasion-tag fallback; awaiting profile review.",
  };
}
export function finderFamilyScore(p: PerfumeData, nature: FinderNature) {
  return getFinderProfile(p).families[nature] || 0;
}
export function finderOccasionScore(p: PerfumeData, occasion: FinderOccasion) {
  return getFinderProfile(p).occasions[occasion] || 0;
}
export function fitsFinderAudience(p: PerfumeData, gender: FinderGender) {
  return getFinderProfile(p).audience[gender] > 0;
}
export type FinderMatch = {
  perfume: PerfumeData;
  score: number;
  reasons: string[];
};
export function recommendPerfumes(
  catalog: PerfumeData[],
  answers: FinderAnswers,
  limit = 3,
): FinderMatch[] {
  if (!answers.gender || !answers.nature || !answers.occasion) return [];
  const unique = new Map<string, PerfumeData>();
  for (const p of catalog) {
    const id = canonicalFinderId(p.id);
    if (!unique.has(id) || p.id === id) unique.set(id, p);
  }
  const matches: FinderMatch[] = [];
  for (const p of unique.values()) {
    if (
      p.visibility === "seo_only" ||
      p.badges?.soldOut ||
      p.badges?.comingSoon
    )
      continue;
    if (
      /discovery|accessor|diffuser|car.fragrance|rose.water|spaces|scenting|naturals/i.test(
        [p.id, p.categoryId, p.category].join(" "),
      )
    )
      continue;
    const profile = getFinderProfile(p);
    const family = profile.families[answers.nature] || 0;
    const occasion = profile.occasions[answers.occasion] || 0;
    const audience = profile.audience[answers.gender];
    // No padding with unrelated scents or unsuitable contexts (e.g. heavy oud for sports).
    if (family < 3 || occasion < 2 || audience <= 0) continue;
    matches.push({
      perfume: p,
      score: (family / 4) * 50 + (occasion / 4) * 30 + (audience / 4) * 20,
      reasons: [
        finderNatures.find((n) => n.id === answers.nature)!.label,
        finderOccasions.find((o) => o.id === answers.occasion)!.label,
      ],
    });
  }
  return matches
    .sort(
      (a, b) =>
        b.score - a.score ||
        canonicalFinderId(a.perfume.id).localeCompare(
          canonicalFinderId(b.perfume.id),
        ),
    )
    .slice(0, Math.max(0, Math.floor(limit)));
}
