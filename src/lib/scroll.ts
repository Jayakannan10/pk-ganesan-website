"use client";

import type Lenis from "lenis";

// One shared Lenis instance. Sections are addressed by data-section, never by #id,
// so the URL stays clean while navigating.
let lenis: Lenis | null = null;
let navigating = false;

/** True while a nav click is scrolling the page (the header stays put meanwhile). */
export const isNavigating = () => navigating;
let navTimer: ReturnType<typeof setTimeout> | undefined;
function startNav() {
  navigating = true;
  clearTimeout(navTimer);
  // fallback in case the visitor interrupts the scroll and onComplete never fires
  navTimer = setTimeout(() => (navigating = false), 2100);
}
const endNav = () => {
  navigating = false;
  clearTimeout(navTimer);
};

export function registerLenis(l: Lenis | null) {
  lenis = l;
}

export function getLenis() {
  return lenis;
}

export function scrollToSection(key: string) {
  const el = document.querySelector<HTMLElement>(`[data-section="${key}"]`);
  if (key === "top") {
    if (lenis) {
      startNav();
      lenis.scrollTo(0, { duration: 1.8, onComplete: endNav });
    } else window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (!el) return;
  // a pinned section can ask to be entered at a set scroll position (see Services)
  const navY = el.dataset.navY ? Number(el.dataset.navY) : null;
  if (lenis) {
    startNav();
    lenis.scrollTo(navY ?? el, {
      duration: 1.8,
      onComplete: endNav,
      offset: 0,
      easing: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    });
  } else {
    if (navY !== null) window.scrollTo({ top: navY, behavior: "smooth" });
    else el.scrollIntoView({ behavior: "smooth" });
  }
}

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Phones and small tablets: same breakpoint the layout uses. */
export const isMobile = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 899px)").matches;

/** Skip section motion on mobile and when the visitor asks for reduced motion. Hero keeps its own path. */
export const quietMotion = () => reducedMotion() || isMobile();
