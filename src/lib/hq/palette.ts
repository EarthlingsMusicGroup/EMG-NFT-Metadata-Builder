/** Desert Glow for the room. Studio Black for the BoomBox. */

export const DESERT = {
  base: "#121315",
  plaster: "#1C1E22",
  plasterDeep: "#15171A",
  floor: "#191B1E",
  floorInlay: "#22262A",
  amber: "#F4A63A",
  teal: "#2BB3A8",
  white: "#F4F1EA",
  grey: "#8E9399",
  wood: "#6A4630",
  vinyl: "#2C262A",
  frame: "#3A3F46",
  screen: "#0C0D10",
} as const;

export const STUDIO = {
  black: "#070708",
  shell: "#101114",
  periwinkle: "#9296F0",
  sage: "#82A0AA",
  white: "#F7F7F5",
} as const;

export const AVATAR_COLORS = [
  DESERT.amber,
  DESERT.teal,
  STUDIO.periwinkle,
  STUDIO.sage,
  DESERT.white,
  DESERT.grey,
  "#C47A4A",
  "#3E4654",
] as const;

export const COLOR_SLOT_COUNT = AVATAR_COLORS.length;
export const SILHOUETTE_COUNT = 3;

export function avatarColor(slot: number): string {
  const index = ((slot % COLOR_SLOT_COUNT) + COLOR_SLOT_COUNT) % COLOR_SLOT_COUNT;
  return AVATAR_COLORS[index];
}
