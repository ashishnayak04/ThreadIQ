export const categories = ["top", "bottom", "layer", "shoe"] as const;
export const occasions = ["everyday", "work", "evening"] as const;
export const weatherTypes = ["warm", "mild", "cool"] as const;
export type Category = typeof categories[number];
export type Occasion = typeof occasions[number];
export type Weather = typeof weatherTypes[number];
export type Piece = { id: string; name: string; category: Category; occasion: Occasion; photo: string };
export const MAX_PIECES = 24;
export const STORAGE_LIMIT = 3_500_000;
export const WARDROBE_KEY = "threadiq.local-wardrobe.v1";

export function parseWardrobe(raw: string | null): Piece[] {
  if (!raw || raw.length > STORAGE_LIMIT) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const seen = new Set<string>();
    return data.filter((p): p is Piece => {
      if (!p || typeof p !== "object" || typeof p.id !== "string" ||
        seen.has(p.id) || typeof p.name !== "string" || p.name.length > 80 ||
        !categories.includes(p.category) || !occasions.includes(p.occasion) ||
        typeof p.photo !== "string" || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.photo)) return false;
      seen.add(p.id);
      return true;
    }).slice(0, MAX_PIECES);
  } catch { return []; }
}

export function serializeWardrobe(pieces: Piece[]) {
  const raw = JSON.stringify(pieces);
  if (pieces.length > MAX_PIECES || raw.length > STORAGE_LIMIT)
    throw new Error("Your device wardrobe is full. Remove a piece or upload a smaller photo.");
  return raw;
}

export function planOutfit(pieces: Piece[], occasion: Occasion, weather: Weather) {
  const choose = (category: Category) =>
    pieces.find(p => p.category === category && p.occasion === occasion) ??
    pieces.find(p => p.category === category);
  const slots: Category[] = ["top", "bottom", ...(weather === "cool" ? ["layer" as const] : []), "shoe"];
  return slots.map(category => {
    const piece = choose(category);
    const suggestion = { top: "A clean, comfortable top", bottom: "Trousers or denim that suit the occasion", layer: "A warm removable layer", shoe: "Comfortable shoes suited to the occasion" }[category];
    return { category, piece, suggestion, matchedOccasion: piece?.occasion === occasion };
  });
}
