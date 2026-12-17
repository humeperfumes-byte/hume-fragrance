// Historical product names must keep resolving after display-name edits.
export const PRODUCT_ROUTE_ALIASES: Record<string, string> = {
  "hume-hugo-boss-inspired-by-hugo-boss-hugo-man": "hugo-boss",
  "hume-althair-inspired-by-parfums-de-marly-altha-r": "althair",
  "hume-althair-inspired-by-pdm-althair": "althair",
  "hume-aqua-inspired-by-giorgio-armani-acqua-di-gio-profondo": "acqua-di-gio-profondo",
  "hume-deep-ocean-inspired-by-giorgio-armani-acqua-di-gio-profondo": "acqua-di-gio-profondo",
  "hume-y-intense-inspired-by-yves-saint-laurent-ysl-y-edp": "ysl-y-edp",
  "hume-y-edp-inspired-by-yves-saint-laurent-ysl-y-edp": "ysl-y-edp",
  "hume-your-intense-inspired-by-emporio-armani-emporio-armani-stronger-with-you-intensely": "stronger-with-you-intensely",
  "hume-your-intense-inspired-by-giorgio-armani-emporio-armani-stronger-with-you-intensely": "stronger-with-you-intensely",
  "hume-intense-you-inspired-by-giorgio-armani-emporio-armani-stronger-with-you-intensely": "stronger-with-you-intensely",
  "hume-blue-edp-inspired-by-chanel-bleu-de-chanel": "bleu-de-chanel",
  "hume-nomade-noir-inspired-by-louis-vuitton-ombre-nomade": "ombre-nomade",
  "hume-omb-nomade-inspired-by-louis-vuitton-ombre-nomade": "ombre-nomade",
  "hume-infinite-vision-inspired-by-louis-vuitton-imagination": "lv-imagination",
  "hume-leather-eclipse-inspired-by-tom-ford-ombre-leather": "ombre-leather",
  "hume-bleu-intense-inspired-by-chanel-bleu-de-chanel": "bleu-de-chanel",
};

// Pre-render redirects avoid making product pages dynamic when old URLs are
// opened with attribution query parameters (for example, from ChatGPT).
export const PRODUCT_ROUTE_REDIRECTS: Record<string, string> = {
  "hume-hugo-boss-inspired-by-hugo-boss-hugo-man": "hume-hugo-boss-man-inspired-by-hugo-boss-hugo-man",
  "hume-althair-inspired-by-parfums-de-marly-altha-r": "hume-althair-inspired-by-parfums-de-marly-althair",
  "hume-althair-inspired-by-pdm-althair": "hume-althair-inspired-by-parfums-de-marly-althair",
  "hume-aqua-inspired-by-giorgio-armani-acqua-di-gio-profondo": "hume-acqua-di-gio-inspired-by-giorgio-armani-acqua-di-gio-profondo",
  "hume-deep-ocean-inspired-by-giorgio-armani-acqua-di-gio-profondo": "hume-acqua-di-gio-inspired-by-giorgio-armani-acqua-di-gio-profondo",
  "hume-y-intense-inspired-by-yves-saint-laurent-ysl-y-edp": "hume-y-edp-inspired-by-yves-saint-laurent-ysl-y-edp",
  "hume-y-edp-inspired-by-yves-saint-laurent-ysl-y-edp": "hume-y-edp-inspired-by-yves-saint-laurent-ysl-y-edp",
  "hume-your-intense-inspired-by-emporio-armani-emporio-armani-stronger-with-you-intensely": "hume-strong-with-you-inspired-by-giorgio-armani-emporio-armani-stronger-with-you-intensely",
  "hume-your-intense-inspired-by-giorgio-armani-emporio-armani-stronger-with-you-intensely": "hume-strong-with-you-inspired-by-giorgio-armani-emporio-armani-stronger-with-you-intensely",
  "hume-intense-you-inspired-by-giorgio-armani-emporio-armani-stronger-with-you-intensely": "hume-strong-with-you-inspired-by-giorgio-armani-emporio-armani-stronger-with-you-intensely",
  "hume-blue-edp-inspired-by-chanel-bleu-de-chanel": "hume-the-blue-inspired-by-chanel-bleu-de-chanel",
  "hume-nomade-noir-inspired-by-louis-vuitton-ombre-nomade": "hume-ombre-nomade-inspired-by-louis-vuitton-ombre-nomade",
  "hume-omb-nomade-inspired-by-louis-vuitton-ombre-nomade": "hume-ombre-nomade-inspired-by-louis-vuitton-ombre-nomade",
  "hume-infinite-vision-inspired-by-louis-vuitton-imagination": "hume-imagine-inspired-by-louis-vuitton-imagination",
  "hume-leather-eclipse-inspired-by-tom-ford-ombre-leather": "hume-omb-leather-inspired-by-tom-ford-ombre-leather",
  "hume-bleu-intense-inspired-by-chanel-bleu-de-chanel": "hume-the-blue-inspired-by-chanel-bleu-de-chanel",
  "tom-ford-oud-wood": "hume-oud-wood-inspired-by-tom-ford-tom-ford-oud-wood",
};

// Keep the ID with existing reviews as the canonical record; preserve the
// duplicate row for historical carts/orders rather than deleting it.
export const PRODUCT_ID_ALIASES: Record<string, string> = {
  "tom-ford-oud-wood": "oud-wood",
};
