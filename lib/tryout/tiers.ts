import type { PackTier } from "@/lib/content/pack-schema";

export const TIER_INFO: Record<PackTier, { id: string; en: string }> = {
  FOUNDATION: { id: "Foundation", en: "Foundation" },
  PRE_INTERMEDIATE: { id: "Elementary – Pre-Intermediate", en: "Elementary – Pre-Intermediate" },
  INTERMEDIATE: { id: "Intermediate", en: "Intermediate" },
  UPPER_INTERMEDIATE: { id: "Upper-Intermediate", en: "Upper-Intermediate" },
  ADVANCED: { id: "Advanced", en: "Advanced" },
  EXPERT: { id: "Expert", en: "Expert" },
};
