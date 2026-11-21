export const HUME_PERFUME_TYPE = "Extrait de Parfum";
export const HUME_PERFUME_OIL_RANGE = "30–40%";
export const HUME_CONCENTRATION_DESCRIPTION = "HUME perfumes are Extrait de Parfum, formulated with 30–40% perfume oil for a rich, concentrated fragrance experience.";
export const HUME_CONCENTRATION_FAQ = {
  question: "What concentration are HUME perfumes?",
  answer: `${HUME_CONCENTRATION_DESCRIPTION} The exact concentration varies by fragrance. Wear time and projection depend on the scent, skin, weather and application.`,
} as const;

export function isHumePersonalPerfume(product: { id?: string; categoryId?: string; category?: string }) {
  const excluded = new Set(["rose-water", "car-fragrance", "naturals", "accessory", "accessories", "diffuser", "diffusers", "spaces", "scenting"]);
  return ![product.id, product.categoryId, product.category].some(value => excluded.has(value?.toLowerCase().trim().replace(/[ _]+/g, "-") || ""));
}

export function withHumeConcentration(description: string, product: { id?: string; categoryId?: string; category?: string }) {
  if (!isHumePersonalPerfume(product) || /30[–-]40%/.test(description)) return description;
  return `${description.trim()} ${HUME_CONCENTRATION_DESCRIPTION}`;
}
