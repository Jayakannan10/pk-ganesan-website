"use client";

import type { Tier } from "./store";

/** What each quality tier turns on. */
export const TIERS = {
  high: { dpr: [1, 2] as [number, number], post: true, dof: true, shadows: true, aa: true },
  medium: { dpr: [1, 1.5] as [number, number], post: true, dof: false, shadows: false, aa: true },
  low: { dpr: [1, 1] as [number, number], post: false, dof: false, shadows: false, aa: false },
} satisfies Record<Tier, unknown>;

/**
 * Pick a tier from the GPU's benchmark score (detect-gpu). Its benchmark tables are served
 * from this site (/public/detect-gpu), so no third-party request is made. Phones never get
 * "high"; anything slow or unknown falls back gracefully.
 */
export async function detectTier(): Promise<Tier> {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const fallback: Tier = coarse ? "low" : "medium";
  try {
    const { getGPUTier } = await import("detect-gpu");
    const result = await Promise.race([
      getGPUTier({ benchmarksURL: "/detect-gpu/benchmarks" }),
      new Promise<null>((r) => setTimeout(() => r(null), 2500)),
    ]);
    if (!result) return fallback;
    const t: Tier = result.tier >= 3 ? "high" : result.tier === 2 ? "medium" : "low";
    return coarse && t === "high" ? "medium" : t;
  } catch {
    return fallback;
  }
}

/** WebGL available and motion welcome? Otherwise the page stays in its 2D form. */
export function canRun3D() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
