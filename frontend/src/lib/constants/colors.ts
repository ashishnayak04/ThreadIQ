// Muted, editorial color map used for outfit artwork & swatches across the app.
export const COLOR_HEX: Record<string, string> = {
  Black: "#2A2620",
  White: "#F4F0E8",
  Cream: "#EFE6D4",
  Ivory: "#F3EEE3",
  Beige: "#D8C9AE",
  Tan: "#C2A878",
  Navy: "#33404F",
  Slate: "#5D6670",
  Gray: "#8B867E",
  Charcoal: "#3A352E",
  Olive: "#6C6C4C",
  Sage: "#8A9B7E",
  Green: "#5F6C50",
  Emerald: "#3F6653",
  Brown: "#6C4F3D",
  Tan2: "#B8946B",
  Burgundy: "#6E2F33",
  Maroon: "#7A3B3B",
  Terracotta: "#B07A5E",
  Rust: "#A8663F",
  DustyRose: "#C58E8B",
  Rose: "#C2737A",
  Blush: "#D9A9A2",
  Mustard: "#C9A34F",
  Gold: "#B8934F",
  Ochre: "#B9883E",
  Blue: "#4A6B8A",
  Denim: "#4C6280",
  Sky: "#8FA9C0",
  Lavender: "#A795B4",
  Lilac: "#B9A8C6",
  Mauve: "#8F6F76",
  Purple: "#6D5A80",
  Camel: "#B98F63",
  Sand: "#D5C6AD",
  Forest: "#3E5342",
  Khaki: "#A49A72",
  Peach: "#E5B79B",
  Pearl: "#E8E2D6",
  Ash: "#B8B2A7",
};

export const FALLBACK_PALETTES: string[][] = [
  ["#8A9B7E", "#D8C9AE", "#33404F"],
  ["#B07A5E", "#EFE6D4", "#6C4F3D"],
  ["#C58E8B", "#E5B79B", "#5D6670"],
  ["#33404F", "#C9A34F", "#EFE6D4"],
  ["#6C6C4C", "#D8C9AE", "#8B867E"],
  ["#A795B4", "#EFE6D4", "#6E2F33"],
];

export function colorToHex(name: string | null | undefined, index = 0): string {
  if (!name) return FALLBACK_PALETTES[index % FALLBACK_PALETTES.length][index % 3];
  const normalized = Object.keys(COLOR_HEX).find(
    (key) => key.toLowerCase() === name.toLowerCase(),
  );
  return normalized ? COLOR_HEX[normalized] : FALLBACK_PALETTES[index % FALLBACK_PALETTES.length][index % 3];
}
