"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LIVE_SECTIONS, POSES, SECTIONS } from "./path";
import { live, useStage } from "./store";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** The element that scrolls: a pinned section's pin-spacer, otherwise the section itself. */
const scroller = (el: HTMLElement) => (el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el);

/**
 * Drives the camera from the page's scroll position. Section starts are measured whenever
 * ScrollTrigger refreshes (so pinned sections' extra scroll is included). The camera rests at
 * a section's moment while it is on screen and flies to the next one during the last screen
 * of scrolling before the next section reaches the top: the flight is the section change.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const starts = useRef<number[]>([]);
  const look = useRef(POSES.top.look.clone());
  const target = useRef({ pos: new THREE.Vector3(), look: new THREE.Vector3() });
  const setActive = useStage((s) => s.setActive);

  useEffect(() => {
    const measure = () => {
      starts.current = SECTIONS.map((k) => {
        const el = document.querySelector<HTMLElement>(`[data-section="${k}"]`);
        return el ? scroller(el).getBoundingClientRect().top + window.scrollY : Number.POSITIVE_INFINITY;
      });
    };
    measure();
    ScrollTrigger.addEventListener("refresh", measure);
    window.addEventListener("resize", measure);
    // start exactly at the hero, without a flight in from the origin
    camera.position.copy(POSES.top.pos);
    camera.lookAt(POSES.top.look);
    return () => {
      ScrollTrigger.removeEventListener("refresh", measure);
      window.removeEventListener("resize", measure);
    };
  }, [camera]);

  useFrame((_, dt) => {
    const y = window.scrollY;
    const vh = window.innerHeight;
    const s = starts.current;
    let stage = 0;
    for (let i = 0; i < s.length - 1; i++) {
      if (y >= s[i + 1]) {
        stage = i + 1;
        continue;
      }
      stage = i + smooth(clamp01((y - (s[i + 1] - vh)) / vh));
      break;
    }
    live.stage = stage;
    setActive(SECTIONS[Math.round(stage)]);

    const i = Math.floor(stage);
    const f = stage - i;
    const a = POSES[SECTIONS[i]];
    const b = POSES[SECTIONS[Math.min(i + 1, SECTIONS.length - 1)]];
    const t = target.current;
    t.pos.lerpVectors(a.pos, b.pos, f);
    t.look.lerpVectors(a.look, b.look, f);
    // a slow, calm follow: never snaps, never overshoots
    const k = 1 - Math.exp(-dt * 5);
    camera.position.lerp(t.pos, k);
    look.current.lerp(t.look, k);
    camera.lookAt(look.current);
  });

  return null;
}

/**
 * Renders only when something can be seen: the tab is visible and no opaque (not yet 3D)
 * section covers the whole viewport.
 */
export function Governor() {
  const setFrameloop = useThree((s) => s.setFrameloop);

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      let covered = false;
      const vh = window.innerHeight;
      for (const k of SECTIONS) {
        if (LIVE_SECTIONS.has(k)) continue;
        const el = document.querySelector<HTMLElement>(`[data-section="${k}"]`);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= 0 && r.bottom >= vh) {
          covered = true;
          break;
        }
      }
      setFrameloop(!document.hidden && !covered ? "always" : "never");
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    document.addEventListener("visibilitychange", queue);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      document.removeEventListener("visibilitychange", queue);
    };
  }, [setFrameloop]);

  return null;
}
