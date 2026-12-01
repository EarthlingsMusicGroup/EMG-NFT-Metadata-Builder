export type QualityTier = "low" | "standard" | "desktop";

export type AvatarCaps = {
  full: number;
  total: number;
};

export function avatarCaps(tier: QualityTier): AvatarCaps {
  if (tier === "low") return { full: 8, total: 24 };
  if (tier === "desktop") return { full: 24, total: 24 };
  return { full: 12, total: 24 };
}

export function detectQualityTier(): QualityTier {
  if (typeof window === "undefined") return "standard";
  const saved = window.localStorage.getItem("hq-quality");
  if (saved === "low" || saved === "standard" || saved === "desktop") return saved;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const saveData = nav.connection?.saveData === true;
  const memory = nav.deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  const narrow = window.matchMedia("(max-width: 900px)").matches;
  if (saveData || memory <= 4 || (narrow && cores <= 4)) return "low";
  if (!narrow && memory >= 8 && cores >= 8) return "desktop";
  return narrow ? "standard" : "desktop";
}

export function pixelRatioFor(tier: QualityTier): [number, number] {
  if (tier === "low") return [0.6, 0.75];
  if (tier === "standard") return [0.75, 1];
  return [1, 1.5];
}
