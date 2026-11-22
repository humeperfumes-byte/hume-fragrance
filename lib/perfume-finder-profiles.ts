import type {
  FinderGender,
  FinderNature,
  FinderOccasion,
} from "@/lib/perfume-finder";
export type FinderProfile = {
  families: Partial<Record<FinderNature, number>>;
  audience: Record<FinderGender, number>;
  occasions: Record<FinderOccasion, number>;
  rationale: string;
};
// Editorial suitability grades, 0 (poor fit) to 4 (strong fit), based on HUME's
// actual note pyramids and scent directions. These are not wear-test scores.
const p = (
  families: FinderProfile["families"],
  audience: [number, number],
  occasions: [number, number, number, number, number],
  rationale: string,
): FinderProfile => ({
  families,
  audience: { Men: audience[0], Women: audience[1] },
  occasions: {
    everyday: occasions[0],
    college: occasions[1],
    "date-night": occasions[2],
    "special-occasions": occasions[3],
    gym: occasions[4],
  },
  rationale,
});
export const finderProfiles: Record<string, FinderProfile> = {
  "acqua-di-gio-profondo": p(
    { fresh: 4 },
    [4, 4],
    [4, 4, 3, 2.5, 4],
    "Marine, citrus and mineral freshness; a shared clean daytime profile.",
  ),
  "lv-imagination": p(
    { fresh: 4 },
    [4, 4],
    [4, 4, 3, 2.5, 4],
    "Citrus, tea and neroli; fresh and versatile across both preferences.",
  ),
  "pacific-chill": p(
    { fresh: 4, fruity: 4 },
    [4, 4],
    [4, 4, 2.75, 2.5, 4],
    "Blackcurrant and bright citrus with mint; fresh/fruity daytime crossover.",
  ),
  hawas: p(
    { fresh: 4, fruity: 3.5 },
    [4, 2.5],
    [3.75, 4, 4, 4, 3.5],
    "Aquatic apple/citrus with spice; brighter social and active wear.",
  ),
  "hawas-ice": p(
    { fresh: 4, fruity: 3.5 },
    [4, 3],
    [3.75, 4, 3.5, 4, 3.5],
    "Crisp citrus/apple/plum over musk and woods.",
  ),
  "sauvage-noir": p(
    { fresh: 4, woody: 3 },
    [4, 1.5],
    [3.75, 3.5, 3.5, 3.75, 3],
    "Peppery citrus/aromatic freshness with a more assertive woody base.",
  ),
  "ysl-y-edp": p(
    { fresh: 3.75, woody: 3 },
    [4, 2],
    [3.75, 3.5, 4, 4, 2.5],
    "Apple, ginger and sage with amberwood; versatile but richer than aquatic scents.",
  ),
  "hugo-boss": p(
    { fresh: 3.75, woody: 3.25, fruity: 3 },
    [4, 2],
    [4, 4, 2.75, 2.5, 3.75],
    "Green apple, grapefruit and herbs over clean woods; casual/work oriented.",
  ),
  "creed-aventus": p(
    { fresh: 3.25, fruity: 4, woody: 4 },
    [4, 2.5],
    [3.75, 3, 3.5, 4, 2],
    "Pineapple/currant and smoky birch; fruity and woody with a polished character.",
  ),
  "bleu-de-chanel": p(
    { fresh: 3.5, woody: 4 },
    [4, 3],
    [4, 3.5, 4, 4, 3],
    "Citrus/mint opening over incense and woods; clean woody versatility.",
  ),
  "terre-de-hermes": p(
    { fresh: 3.25, woody: 4 },
    [4, 2.5],
    [4, 3, 3, 3.5, 2.5],
    "Grapefruit, mineral notes and dry vetiver/cedar; strongest in everyday/formal contexts.",
  ),
  "creed-viking": p(
    { fresh: 3.25, woody: 4 },
    [4, 2],
    [3.75, 3, 3, 3.5, 2.5],
    "Mint, pepper and citrus over dry woods; aromatic woody daytime direction.",
  ),
  "srk-special": p(
    { woody: 4, fresh: 3 },
    [4, 2.5],
    [4, 2.5, 3.5, 4, 1],
    "Neroli and iris over sandalwood/cedar; polished, softer formal woods.",
  ),
  "oud-wood": p(
    { woody: 4, "dark-animalic": 3.25 },
    [4, 4],
    [2.75, 1.5, 4, 4, 0],
    "Oud, sandalwood and cardamom; shared refined woods for evenings and occasions.",
  ),
  "myrrh-tonka": p(
    { woody: 3.5, "sweet-sexy": 3.5, "dark-animalic": 3.25 },
    [4, 4],
    [2.5, 1.5, 4, 4, 0],
    "Myrrh with tonka, almond and vanilla; resinous and warm rather than sporty.",
  ),
  althair: p(
    { "sweet-sexy": 4, woody: 3 },
    [4, 4],
    [2.75, 2.5, 3.75, 3.75, 0],
    "Bourbon vanilla, praline and spice with guaiac wood; warm shared gourmand.",
  ),
  "angels-share": p(
    { "sweet-sexy": 4, woody: 3 },
    [4, 4],
    [1.5, 1, 4, 4, 0],
    "Cognac, cinnamon, praline and vanilla; rich evening gourmand.",
  ),
  "stronger-with-you-intensely": p(
    { "sweet-sexy": 4, woody: 3 },
    [4, 2.5],
    [1.75, 1.5, 4, 4, 0],
    "Toffee, vanilla, amber and suede; sweet evening/social profile.",
  ),
  "most-wanted": p(
    { "sweet-sexy": 4, woody: 3.25 },
    [4, 2],
    [1.75, 1.5, 4, 4, 0],
    "Red ginger, woods and bourbon vanilla; warm evening contrast.",
  ),
  "le-male-elixir": p(
    { "sweet-sexy": 4, "dark-animalic": 3 },
    [4, 2.5],
    [1.5, 1, 4, 4, 0],
    "Honey/vanilla/tonka and tobacco; rich sweet statement profile.",
  ),
  "lattafa-khamrah-qahwa-100ml": p(
    { "sweet-sexy": 4, "dark-animalic": 3 },
    [4, 4],
    [1.5, 1, 4, 4, 0],
    "Coffee, cinnamon, caramel and vanilla; dense gourmand suited to social evenings.",
  ),
  "black-opium": p(
    { "sweet-sexy": 4, floral: 3 },
    [2, 4],
    [2, 1.5, 4, 4, 0],
    "Coffee/vanilla with jasmine; sweet floral evening character.",
  ),
  goddess: p(
    { "sweet-sexy": 4, floral: 3 },
    [2.5, 4],
    [2.75, 2.5, 4, 3.5, 0],
    "Lavender and layered vanilla; aromatic sweet rather than fresh aquatic.",
  ),
  "good-girl": p(
    { floral: 4, "sweet-sexy": 3.5 },
    [1.5, 4],
    [1.5, 1, 4, 4, 0],
    "Tuberose/jasmine with almond, coffee and cocoa; floral gourmand for evenings.",
  ),
  "libre-intense": p(
    { floral: 4, "sweet-sexy": 3.5 },
    [2.5, 4],
    [2.75, 1.75, 4, 4, 0],
    "Lavender/orange blossom and vanilla; warm floral, not a fresh scent from citrus alone.",
  ),
  flora: p(
    { floral: 4, fruity: 2 },
    [2, 4],
    [4, 4, 3.5, 3.5, 2.5],
    "Peony, rose and osmanthus with citrus; lighter floral daytime direction.",
  ),
  "bright-crystal": p(
    { floral: 4, fruity: 3.5, fresh: 3 },
    [2, 4],
    [4, 4, 3, 2.75, 3],
    "Peony/lotus with pomegranate and iced citrus; airy floral-fruity profile.",
  ),
  jadore: p(
    { floral: 4 },
    [2, 4],
    [4, 3, 3.5, 4, 1],
    "Ylang-ylang, rose and jasmine; elegant floral for day and special occasions.",
  ),
  "no-5": p(
    { floral: 4, woody: 2.5 },
    [1.5, 4],
    [3.5, 2, 3.5, 4, 0],
    "Aldehydic flowers, iris and warm woods; classic polished floral.",
  ),
  her: p(
    { fruity: 4, floral: 3.5, "sweet-sexy": 3 },
    [2, 4],
    [3.5, 4, 4, 3.5, 1.5],
    "Berries, violet and jasmine over creamy amber; playful fruity-floral sweetness.",
  ),
  "night-out": p(
    { fruity: 4, "sweet-sexy": 3.5, woody: 3 },
    [4, 4],
    [1.75, 1.5, 4, 4, 0],
    "Dragon fruit/apple with cognac, spice, toffee and suede; an evening fruity amber.",
  ),
  "ombre-leather": p(
    { "dark-animalic": 4, woody: 3 },
    [4, 4],
    [1.75, 1, 4, 4, 0],
    "Leather, cardamom and amber; dark evening leather, not a gym or classroom default.",
  ),
  "ombre-nomade": p(
    { "dark-animalic": 4, woody: 3.5 },
    [4, 4],
    [1, 0.5, 3.5, 4, 0],
    "Oud, incense, saffron and rose; a dense dark special-occasion profile.",
  ),
  "red-tobacco": p(
    { "dark-animalic": 4, woody: 3.25, "sweet-sexy": 3 },
    [4, 3],
    [0.75, 0.5, 3.5, 4, 0],
    "Tobacco, oud, incense and warm spice; dark statement rather than everyday freshness.",
  ),
  // Referenced in the brief; these participate only when public and available.
  "homme-intense": p(
    { woody: 4, floral: 3 },
    [4, 2.5],
    [3, 2, 4, 4, 0],
    "Iris and soft woods; refined woody floral for dressed-up settings.",
  ),
  "dior-homme-intense": p(
    { woody: 4, floral: 3 },
    [4, 2.5],
    [3, 2, 4, 4, 0],
    "Iris and soft woods; refined woody floral for dressed-up settings.",
  ),
  "tobacco-vanille": p(
    { "dark-animalic": 4, "sweet-sexy": 4 },
    [4, 4],
    [1, 0.5, 4, 4, 0],
    "Tobacco and vanilla; dense dark gourmand evening direction.",
  ),
};
