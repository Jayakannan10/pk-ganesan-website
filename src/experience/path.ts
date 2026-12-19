"use client";

import * as THREE from "three";

/**
 * The camera's route across the desk. Each section of the page has a "moment" placed along
 * the desk (x grows to the right); the camera holds at a moment while its section is on
 * screen and flies to the next while the next section scrolls in.
 */

export const SECTIONS = ["top", "about", "team", "services", "process", "checklist", "contact"] as const;
export type SectionKey = (typeof SECTIONS)[number];

/**
 * Sections whose DOM is see-through, so the desk shows behind them. Grows as each moment is
 * built; the others keep their own background and the scene sleeps while they cover it.
 */
export const LIVE_SECTIONS = new Set<string>(["top"]);

export const FOV = 35;

/**
 * The hero is framed exactly as before: camera 8 units in front of the sheet, looking at it.
 * That frame sits above the desk and is tipped forward, so the desk shows below the deed.
 */
export const HERO_FRAME = {
  origin: new THREE.Vector3(0, 1.55, 0),
  tilt: -0.3,
  distance: 8,
};

/** The lamp stands to the left of and behind the deed; its light is the scene's key. */
export const LAMP = {
  base: new THREE.Vector3(-5.0, 0, -2.6),
  /** where the bulb sits, under the shade (kept at the frame's edge, clear of the headline) */
  bulb: new THREE.Vector3(-3.9, 2.25, -2.25),
};

export type Pose = { pos: THREE.Vector3; look: THREE.Vector3 };

const heroPose = (): Pose => {
  const { origin, tilt, distance } = HERO_FRAME;
  const offset = new THREE.Vector3(0, 0, distance).applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt);
  return { pos: origin.clone().add(offset), look: origin.clone() };
};

const at = (x: number, y: number, z: number, lx: number, ly: number, lz: number): Pose => ({
  pos: new THREE.Vector3(x, y, z),
  look: new THREE.Vector3(lx, ly, lz),
});

/** Where the camera rests for each section. Later moments are placeholders until built. */
export const POSES: Record<SectionKey, Pose> = {
  top: heroPose(),
  about: at(7.5, 3.4, 6.2, 7.5, 0.6, -0.4),
  team: at(13.5, 2.6, 5.4, 13.5, 0.5, -0.2),
  services: at(19.5, 3.2, 6.4, 19.5, 0.9, -0.6),
  process: at(25.5, 5.2, 4.6, 25.5, 0, -0.4),
  checklist: at(31.5, 3.6, 5.8, 31.5, 0.4, -0.6),
  contact: at(34, 6, 13, 36.5, 1.2, -2),
};
