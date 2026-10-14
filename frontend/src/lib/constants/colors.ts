// High-fashion luxury editorial color system for ThreadIQ
// Curated palettes ensuring every described color integrates harmoniously with the warm champagne & sage theme.

export const COLOR_HEX: Record<string, string> = {
  // Neutrals & Monochromes
  black: "#1F1D1B",
  charcoal: "#2F2B28",
  anthracite: "#3A3633",
  noir: "#181716",
  white: "#FAF8F5",
  "crisp white": "#FFFFFF",
  "silk white": "#F7F5F0",
  ivory: "#F4EFE6",
  cream: "#EFE8DC",
  pearl: "#ECE6DB",
  vanilla: "#F3EDE0",
  bone: "#E8E2D5",
  eggshell: "#F2EDE4",
  chalk: "#ECE8E1",

  // Warm Earth & Cashmere
  sand: "#D8CCBC",
  beige: "#D5C8B4",
  oatmeal: "#DDD4C6",
  cashmere: "#D9CFBF",
  biscuit: "#D2C2AA",
  tan: "#C4A987",
  camel: "#B88E5E",
  toffee: "#A77B4D",
  caramel: "#9E6D3B",
  cognac: "#8E5429",
  cinnamon: "#98502E",
  terracotta: "#B26749",
  rust: "#A55333",
  clay: "#A36D5A",
  sienna: "#8C4830",
  brown: "#5F4335",
  espresso: "#3D2B22",
  chocolate: "#483226",
  mocha: "#584236",
  taupe: "#8C7D70",
  khaki: "#9C9279",

  // Greens, Sage & Olives (Brand signature)
  sage: "#7D9172",
  "light sage": "#9FB096",
  "deep sage": "#526349",
  olive: "#6B7355",
  "dark olive": "#4D543B",
  moss: "#5E6A4B",
  forest: "#364A3B",
  pine: "#2E4133",
  emerald: "#2D5A46",
  jade: "#466B59",
  eucalyptus: "#809986",
  mint: "#A3BCAB",
  pistachio: "#B5C4A7",
  celadon: "#A6BAA4",
  seafoam: "#9BB7A8",
  artichoke: "#8E967D",

  // Blues & Cool Naturals
  navy: "#233142",
  "midnight navy": "#1B2430",
  "royal navy": "#2A3C52",
  denim: "#415A77",
  "light denim": "#6E88A6",
  "raw denim": "#27394E",
  indigo: "#313E59",
  cobalt: "#2B4C7E",
  slate: "#596877",
  steel: "#6D7B89",
  sky: "#89A7C2",
  powder: "#AEC3D6",
  cerulean: "#467599",
  ice: "#CFDCE6",
  teal: "#315C63",
  petrol: "#2C4A52",

  // Warm Golds, Ochre & Sunsets
  gold: "#C5A880",
  "champagne gold": "#D6C3A3",
  "brushed gold": "#BFA06B",
  metallic: "#C8B28B",
  ochre: "#B88939",
  mustard: "#C59942",
  honey: "#CFA459",
  amber: "#BE7D34",
  saffron: "#C68233",
  copper: "#AC6644",
  bronze: "#875C36",
  apricot: "#DE9F7E",
  peach: "#E2AA8D",
  coral: "#D87B6C",

  // Pinks, Roses & Wines
  blush: "#DCB5AC",
  "dusty rose": "#BF8B87",
  rose: "#BA6F75",
  mauve: "#9E7A82",
  peony: "#C9848D",
  flamingo: "#D89599",
  terracotta_rose: "#B8756E",
  berry: "#873B4D",
  burgundy: "#672834",
  bordeaux: "#5C1E2B",
  maroon: "#6F2D33",
  wine: "#59212C",
  crimson: "#7E232E",
  plum: "#5C3A4D",
  aubergine: "#452839",

  // Purples & Lavenders
  lavender: "#A49BB6",
  lilac: "#B8ADC9",
  violet: "#6A5880",
  amethyst: "#7A648B",
  wisteria: "#998CAE",
  periwinkle: "#8B95BD",
  heather: "#968B99",
};

export const FALLBACK_PALETTES: string[][] = [
  ["#7D9172", "#D5C8B4", "#233142"], // Sage, Beige, Navy
  ["#B88E5E", "#FAF8F5", "#2F2B28"], // Camel, Silk, Charcoal
  ["#672834", "#EFE8DC", "#8E5429"], // Burgundy, Cream, Cognac
  ["#2D5A46", "#D6C3A3", "#FAF8F5"], // Emerald, Gold, Silk
  ["#596877", "#F4EFE6", "#3D2B22"], // Slate, Ivory, Espresso
  ["#BF8B87", "#D8CCBC", "#526349"], // Dusty Rose, Sand, Deep Sage
  ["#415A77", "#FAF8F5", "#C5A880"], // Denim, Silk, Gold
  ["#B26749", "#ECE6DB", "#3A3633"], // Terracotta, Pearl, Anthracite
];

/**
 * Robust color resolver that takes any color name (e.g. "Midnight Navy", "sage green", "camel wool")
 * or hex/rgb, and maps it to a calibrated luxury tone.
 */
export function colorToHex(name: string | null | undefined, index = 0): string {
  if (!name) return FALLBACK_PALETTES[index % FALLBACK_PALETTES.length][index % 3];

  const trimmed = name.trim();

  // If already a hex color
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) {
    return trimmed;
  }

  const clean = trimmed.toLowerCase();

  // Exact match
  if (COLOR_HEX[clean]) {
    return COLOR_HEX[clean];
  }

  // Substring match (e.g., "dark navy blue" -> matches "navy" or "midnight navy")
  const matchedKey = Object.keys(COLOR_HEX).find((key) => clean.includes(key));
  if (matchedKey) {
    return COLOR_HEX[matchedKey];
  }

  // Fallback to balanced palette
  return FALLBACK_PALETTES[index % FALLBACK_PALETTES.length][index % 3];
}

/**
 * Returns whether a color hex is dark, for automatic text contrast.
 */
export function isDarkColor(hex: string): boolean {
  const cleanHex = hex.replace("#", "");
  const r = parseInt(cleanHex.substring(0, 2), 16) || 128;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 128;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 128;
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq < 138;
}
