"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useLang } from "@/lib/lang";
import type { Bi } from "@/lib/content";

// Small action label that follows the mouse over things you can act on.
// The native pointer cursor stays; this only says what a click will do.
const labels: Record<string, Bi> = {
  call: { ta: "அழைக்க", en: "Call" },
  copy: { ta: "நகலெடு", en: "Copy" },
  whatsapp: { ta: "WhatsApp", en: "WhatsApp" },
  map: { ta: "வரைபடம்", en: "Map" },
  tick: { ta: "குறியிடு", en: "Tick" },
  go: { ta: "செல்ல", en: "Go" },
};

export default function CursorLabel() {
  const ref = useRef<HTMLDivElement>(null);
  const [key, setKey] = useState<string | null>(null);
  const lang = useLang();

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const el = ref.current!;
    const xTo = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3.out" });
    let current: string | null = null;
    let last = { x: -1, y: -1 };
    let frame = 0;

    const update = (target: Element | null) => {
      const next = target?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? null;
      if (next !== current) {
        current = next;
        setKey(next);
      }
    };
    const move = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY };
      xTo(e.clientX + 18);
      yTo(e.clientY + 20);
      update(e.target as Element | null);
    };
    // content moves under a still mouse while scrolling
    const scroll = () => {
      if (last.x < 0 || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update(document.elementFromPoint(last.x, last.y));
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", scroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className={`cursor-label${key ? " is-on" : ""}`} ref={ref} aria-hidden="true">
      <span>{key && labels[key] ? labels[key][lang] : ""}</span>
    </div>
  );
}
