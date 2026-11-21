import type { PerfumeData } from "@/data/perfumes";
import { isDiscoverySetProductId } from "@/lib/discovery-set";

export const OCCASION_EDITS: Record<string, {
  description: string;
  picks: Record<string, string>;
}> = {
  "date-night": {
    description: "Warm woods, soft florals and a little sweetness for dinner or an evening together.",
    picks: {
      althair: "Bourbon vanilla and praline give it a warm, softly sweet finish.",
      "most-wanted": "Ginger gives the vanilla and woods a spicy opening.",
      her: "Berries and creamy amber make for a fruitier evening pick.",
      "black-opium": "Coffee and vanilla suit an evening that calls for something richer.",
      "stronger-with-you-intensely": "Toffee, cinnamon and amber give this a cosy sweetness.",
    },
  },
  "college-school": {
    description: "Easygoing citrus, fruit and clean woods for classes, campus and coffee breaks.",
    picks: {
      "pacific-chill": "Citrus and mint make for a crisp start to the day.",
      "hugo-boss": "Green apple and cedar make an easy everyday pairing.",
      her: "Berries and violet are a playful alternative to citrus.",
      flora: "Peony and mandarin give this floral a bright opening.",
      "lv-imagination": "Citron and black tea are a fresh option for long days.",
    },
  },
  "gym-sports": {
    description: "Reach for crisp citrus or aquatic scents after a workout. In shared spaces, start with one spray.",
    picks: {
      "acqua-di-gio-profondo": "Marine notes and green mandarin give it a cool, aquatic feel.",
      "pacific-chill": "Lemon and peppermint keep the opening brisk.",
      "hugo-boss": "Green apple and grapefruit are a crisp alternative to marine notes.",
      hawas: "Apple and marine notes work if you prefer a sweeter fresh scent.",
    },
  },
  "office-daily": {
    description: "Citrus, gentle florals and dry woods for workdays, meetings and everyday wear.",
    picks: {
      "lv-imagination": "Black tea and citrus keep the scent crisp and understated.",
      flora: "Peony and mandarin give you a floral option for daytime.",
      "terre-de-hermes": "Grapefruit and vetiver suit a dry, less sweet preference.",
      "pacific-chill": "Citrus and mint are an easygoing alternative to woods.",
      "no-5": "Iris and rose suit a classic powdery floral preference.",
    },
  },
  "night-out": {
    description: "Richer amber, leather and spice for parties, concerts and late plans.",
    picks: {
      "night-out": "Cognac, suede and toffee give this HUME scent a warm, textured finish.",
      "good-girl": "Tuberose and cocoa make for a rich floral.",
      "le-male-elixir": "Honey, tobacco and vanilla give it a sweet, deep dry-down.",
      "ombre-leather": "Cardamom and leather suit a drier evening scent.",
      "red-tobacco": "Tobacco and cinnamon are an option if you like bold spice.",
    },
  },
  "first-impression": {
    description: "Distinctive scents for interviews, first meetings and introductions. Keep the application light indoors.",
    picks: {
      "creed-aventus": "Pineapple and birch balance a fruity opening with smoky woods.",
      flora: "Peony and rose make for a bright floral introduction.",
      "tom-ford-oud-wood": "Cardamom and sandalwood make a warm choice for an evening introduction.",
      "terre-de-hermes": "Orange and vetiver give it a crisp, dry character.",
      "libre-intense": "Lavender and orange blossom suit a dressier first meeting.",
    },
  },
};

export type OccasionAudience = "all" | "men" | "women";

export function getOccasionAudience(value?: string | string[]): OccasionAudience {
  const normalized = typeof value === "string" ? value.toLowerCase() : undefined;
  return normalized === "men" || normalized === "women" ? normalized : "all";
}

export function getOccasionPicks(products: PerfumeData[], slug: string, audience: OccasionAudience) {
  const picks = OCCASION_EDITS[slug].picks;
  const order = Object.keys(picks);
  return products
    .filter((product) => {
      if (
        product.visibility === "seo_only" ||
        product.badges?.soldOut ||
        product.badges?.comingSoon ||
        isDiscoverySetProductId(product.id)
      ) {
        return false;
      }
      const tags = (product.longevity?.occasion ?? []).map((tag) => tag.trim().toLowerCase());
      const assignedTo = (group: "men" | "women") =>
        tags.includes(`${slug}:${group}`) || tags.includes(`${slug}-${group}`);
      const general = tags.includes(slug);
      const assigned = general || assignedTo("men") || assignedTo("women");
      if (!assigned && !Object.hasOwn(picks, product.id)) return false;
      if (audience === "all") return true;
      const gender = product.gender.toLowerCase();
      if (gender !== audience && gender !== "unisex") return false;
      return !assigned || general || assignedTo(audience);
    })
    .sort((a, b) => {
      const rank = (id: string) => Object.hasOwn(picks, id) ? order.indexOf(id) : order.length;
      return rank(a.id) - rank(b.id);
    })
    .map((product) => ({ product, reason: picks[product.id] }));
}
