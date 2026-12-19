"use client";

import { create } from "zustand";

export type Tier = "high" | "medium" | "low";

type StageState = {
  /** quality tier, decided once per visit from the GPU */
  tier: Tier;
  /** section the camera is at (data-section key) */
  active: string;
  /** item under the pointer in the 3D scene, if any */
  hovered: string | null;
  setTier: (tier: Tier) => void;
  setActive: (active: string) => void;
  setHovered: (hovered: string | null) => void;
};

export const useStage = create<StageState>()((set) => ({
  tier: "medium",
  active: "top",
  hovered: null,
  setTier: (tier) => set({ tier }),
  setActive: (active) => set((s) => (s.active === active ? s : { active })),
  setHovered: (hovered) => set((s) => (s.hovered === hovered ? s : { hovered })),
}));

/**
 * Values that change every frame (scroll position, pointer, device tilt). They live outside
 * React so writing them never re-renders anything; the scene reads them in useFrame.
 */
export const live = {
  /** camera position along the page: section index + fraction of the flight to the next */
  stage: 0,
  /** pointer in -1…1 (mouse, or touch on iOS) */
  pointer: { x: 0, y: 0 },
  /** device tilt in -1…1 (Android gyroscope); null until a reading arrives */
  tilt: null as { x: number; y: number } | null,
};
