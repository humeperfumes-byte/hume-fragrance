/** Prototype fixtures only. Deliberately independent of the live catalog/cart. */
export type CategoryId = "fresh" | "floral" | "woody" | "spicy" | "sweet" | "oud" | "gourmand";
export type WallId = "left" | "middle" | "right";
export type BoutiqueCategory = {
  id: CategoryId;
  name: string;
  wall: WallId;
  color: string;
  mood: string;
  position: [number, number, number];
  rotation: number;
  width: number;
};
export type BoutiqueProduct = {
  id: string;
  category: CategoryId;
  name: string;
  description: string;
  price: number;
  color: string;
  shape: "square" | "round";
  notes: { top: string[]; heart: string[]; base: string[] };
};

export const BOUTIQUE_CATEGORIES: BoutiqueCategory[] = [
  { id: "fresh", name: "Fresh", wall: "left", color: "#a4c5b0", mood: "A breath of somewhere new.", position: [-5.35, 2.05, -1.5], rotation: Math.PI / 2, width: 5.1 },
  { id: "floral", name: "Floral", wall: "left", color: "#d9a5ae", mood: "Petals, with a little personality.", position: [-5.35, 0.65, -1.5], rotation: Math.PI / 2, width: 5.1 },
  { id: "woody", name: "Woody", wall: "middle", color: "#c3a37b", mood: "Grounded. Warm. Quietly magnetic.", position: [0, 2.3, -5.1], rotation: 0, width: 6.5 },
  { id: "spicy", name: "Spicy", wall: "middle", color: "#d19b76", mood: "A little heat changes everything.", position: [0, 0.9, -5.1], rotation: 0, width: 6.5 },
  { id: "sweet", name: "Sweet / Sexy", wall: "middle", color: "#bd8f9b", mood: "Made for getting a little closer.", position: [0, -0.5, -5.1], rotation: 0, width: 6.5 },
  { id: "oud", name: "Dark / Oud", wall: "right", color: "#ab9bba", mood: "Depth that stays with you.", position: [5.35, 2.05, -1.5], rotation: -Math.PI / 2, width: 5.1 },
  { id: "gourmand", name: "Gourmand", wall: "right", color: "#d6bb89", mood: "An irresistible kind of comfort.", position: [5.35, 0.65, -1.5], rotation: -Math.PI / 2, width: 5.1 },
];

type ProductSeed = [string, string, string, string, string[], string[], string[]];
const seeds: Record<CategoryId, ProductSeed[]> = {
  fresh: [
    ["morning-tide", "Morning Tide", "Salt air, crisp citrus, and the feeling of an open horizon.", "#b5d8c9", ["Bergamot", "Sea salt"], ["Neroli", "Green tea"], ["White musk", "Cedar"]],
    ["citron-veil", "Citron Veil", "A bright citrus opening settles into clean, soft woods.", "#d2dcb0", ["Lemon", "Grapefruit"], ["Verbena", "Basil"], ["Vetiver", "Musk"]],
    ["rain-study", "Rain Study", "Cool green leaves and the hush after summer rain.", "#a1bdc7", ["Green apple", "Mint"], ["Violet leaf", "Water lily"], ["Moss", "Cedar"]],
    ["open-air", "Open Air", "An airy, easygoing blend with a mineral finish.", "#c5d7d1", ["Mandarin", "Juniper"], ["Lavender", "Sage"], ["Amber", "White musk"]],
  ],
  floral: [
    ["rose-letter", "Rose Letter", "A modern rose with a tender, woody signature.", "#d8a4aa", ["Lychee", "Pink pepper"], ["Rose", "Peony"], ["Cedar", "Musk"]],
    ["petal-hour", "Petal Hour", "White flowers unfolding in the last light of the day.", "#dfc0a7", ["Pear", "Bergamot"], ["Jasmine", "Tuberose"], ["Sandalwood", "Musk"]],
    ["iris-silhouette", "Iris Silhouette", "Powdery iris softened with suede and warm woods.", "#beb0c8", ["Violet", "Mandarin"], ["Iris", "Heliotrope"], ["Suede", "Sandalwood"]],
    ["wild-bloom", "Wild Bloom", "A small, untamed garden in a bottle.", "#c8b4aa", ["Blackcurrant", "Lemon"], ["Magnolia", "Rose"], ["Moss", "Amber"]],
  ],
  woody: [
    ["cedar-ritual", "Cedar Ritual", "Dry cedar and creamy sandalwood, composed and unhurried.", "#bd9466", ["Bergamot", "Cardamom"], ["Cedar", "Violet"], ["Sandalwood", "Amber"]],
    ["sandal-still", "Sandal Still", "Smooth sandalwood with a soft, almost milky warmth.", "#d4b88a", ["Fig", "Black pepper"], ["Sandalwood", "Iris"], ["Cashmere wood", "Musk"]],
    ["forest-form", "Forest Form", "A walk through cool woods, with green light overhead.", "#8f9b78", ["Juniper", "Bergamot"], ["Cypress", "Cedar"], ["Vetiver", "Oakmoss"]],
    ["grain-and-gold", "Grain & Gold", "Polished woods wrapped in a low amber glow.", "#c7a266", ["Orange", "Saffron"], ["Guaiac wood", "Rose"], ["Amber", "Patchouli"]],
  ],
  spicy: [
    ["saffron-hour", "Saffron Hour", "Golden saffron, dry spice, and a lingering amber trail.", "#c28c5c", ["Saffron", "Ginger"], ["Cinnamon", "Rose"], ["Amber", "Cedar"]],
    ["pepper-skin", "Pepper Skin", "Fresh cracked pepper against warm, supple woods.", "#b99474", ["Black pepper", "Bergamot"], ["Cardamom", "Geranium"], ["Vetiver", "Musk"]],
    ["ember-tea", "Ember Tea", "Spiced black tea with a whisper of woodsmoke.", "#ab775a", ["Ginger", "Orange"], ["Black tea", "Clove"], ["Guaiac wood", "Tonka"]],
    ["copper-night", "Copper Night", "A warm, textured blend for a night without a plan.", "#b68a67", ["Nutmeg", "Pink pepper"], ["Cinnamon", "Lavender"], ["Amber", "Patchouli"]],
  ],
  sweet: [
    ["velvet-after", "Velvet After", "Dark berries and vanilla, close to the skin.", "#b47983", ["Blackberry", "Pink pepper"], ["Rose", "Jasmine"], ["Vanilla", "Musk"]],
    ["amber-kiss", "Amber Kiss", "Golden amber with a softly sweet, resinous heart.", "#c4926e", ["Mandarin", "Plum"], ["Benzoin", "Orange blossom"], ["Amber", "Tonka"]],
    ["soft-danger", "Soft Danger", "A bright opening gives way to an intimate vanilla trail.", "#ba9cac", ["Pear", "Bergamot"], ["Orchid", "Jasmine"], ["Vanilla", "Sandalwood"]],
    ["midnight-silk", "Midnight Silk", "Plum, soft florals, and the warmth of cashmere.", "#9d7c93", ["Plum", "Cherry"], ["Rose", "Heliotrope"], ["Cashmere wood", "Tonka"]],
  ],
  oud: [
    ["oud-nocturne", "Oud Nocturne", "A deep oud accord with a quiet rose at its heart.", "#8e786c", ["Saffron", "Black pepper"], ["Oud accord", "Rose"], ["Leather accord", "Amber"]],
    ["smoke-archive", "Smoke Archive", "Incense and dark woods, softened by resin.", "#877e8d", ["Elemi", "Cardamom"], ["Incense", "Cedar"], ["Labdanum", "Oud accord"]],
    ["black-resin", "Black Resin", "Rich resins and a dry, shadowy wood signature.", "#8c7665", ["Bergamot", "Clove"], ["Myrrh", "Patchouli"], ["Benzoin", "Oud accord"]],
    ["dusk-leather", "Dusk Leather", "Supple leather, dark violet, and a smoky finish.", "#9c8a80", ["Saffron", "Juniper"], ["Violet", "Leather accord"], ["Oud accord", "Vetiver"]],
  ],
  gourmand: [
    ["vanilla-fold", "Vanilla Fold", "Vanilla bean with toasted warmth and a soft finish.", "#d4b480", ["Almond", "Mandarin"], ["Vanilla", "Heliotrope"], ["Tonka", "Sandalwood"]],
    ["cafe-creme", "Café Crème", "Dark coffee meets the comfort of a creamy vanilla accord.", "#b49778", ["Coffee", "Cardamom"], ["Cacao", "Vanilla"], ["Benzoin", "Musk"]],
    ["pistachio-cloud", "Pistachio Cloud", "A playful nutty accord, balanced with gentle woods.", "#bbc19a", ["Pistachio accord", "Pear"], ["Almond blossom", "Heliotrope"], ["Vanilla", "Cedar"]],
    ["caramel-muse", "Caramel Muse", "Salted caramel and warm amber, slowly unfolding.", "#c9a170", ["Sea salt", "Orange"], ["Caramel accord", "Jasmine"], ["Vanilla", "Amber"]],
  ],
};

export const BOUTIQUE_PRODUCTS: BoutiqueProduct[] = BOUTIQUE_CATEGORIES.flatMap((category) =>
  seeds[category.id].map(([id, name, description, color, top, heart, base], index) => ({
    id, name, description, color, category: category.id,
    price: 799 + (index % 3) * 100,
    shape: index % 2 === 0 ? "square" as const : "round" as const,
    notes: { top, heart, base },
  })),
);

export const CATEGORY_BY_ID = Object.fromEntries(BOUTIQUE_CATEGORIES.map((category) => [category.id, category])) as Record<CategoryId, BoutiqueCategory>;
export const PRODUCT_BY_ID = new Map(BOUTIQUE_PRODUCTS.map((product) => [product.id, product]));
export const formatPrice = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
