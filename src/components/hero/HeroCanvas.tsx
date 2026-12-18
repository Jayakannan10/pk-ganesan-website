"use client";

import { useEffect, useRef } from "react";
import { useLang } from "@/lib/lang";
import { DeedScene, type SceneFonts } from "./DeedScene";
import { heroBus } from "./bus";

function cssFont(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export default function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<DeedScene | null>(null);
  const lang = useLang();
  const langRef = useRef(lang);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let scene: DeedScene | null = null;
    let cancelled = false;
    const cleanups: (() => void)[] = [];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const fonts: SceneFonts = {
      serifTa: cssFont("--font-serif-ta", "serif"),
      serifEn: cssFont("--font-serif-en", "serif"),
      sansTa: cssFont("--font-sans-ta", "sans-serif"),
      mono: cssFont("--font-mono", "monospace"),
    };

    // The deed is drawn on 2D canvases, so every face it uses (both languages) must be loaded first.
    Promise.all([
      document.fonts.load(`700 70px ${fonts.serifTa}`, "கிரைய பத்திரம் முருகேசன்"),
      document.fonts.load(`400 22px ${fonts.serifTa}`, "கிரைய பத்திரம் முருகேசன்"),
      document.fonts.load(`600 25px ${fonts.sansTa}`, "விற்பவர் கையொப்பம்"),
      document.fonts.load(`500 22px ${fonts.mono}`, "SALE DEED 1284"),
      document.fonts.load(`600 70px ${fonts.serifEn}`, "SALE DEED Seller"),
      document.fonts.load(`italic 400 26px ${fonts.serifEn}`, "This deed of sale"),
      document.fonts.load(`800 92px ${fonts.serifEn}`, "PKG"),
    ])
      .catch(() => {})
      .then(() => {
        if (cancelled) return;
        try {
          scene = new DeedScene(el, fonts, langRef.current);
        } catch {
          el.style.display = "none"; // no WebGL: the page still works without the 3D layer
          return;
        }
        scene.source = heroBus;
        sceneRef.current = scene;
        const s = scene;

        const resize = () => {
          const r = el.parentElement!.getBoundingClientRect();
          s.resize(r.width, r.height);
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(el.parentElement!);
        cleanups.push(() => ro.disconnect());

        if (reduced) {
          heroBus.intro = 1;
          s.still();
          const onScroll = () => s.still();
          window.addEventListener("scroll", onScroll, { passive: true });
          cleanups.push(() => window.removeEventListener("scroll", onScroll));
          return;
        }

        const onMove = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          s.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        cleanups.push(() => window.removeEventListener("pointermove", onMove));

        // Only render while the hero is on screen and the tab is visible.
        let onScreen = true;
        const sync = () => (onScreen && !document.hidden ? s.start() : s.stop());
        const io = new IntersectionObserver(([entry]) => {
          onScreen = entry.isIntersecting;
          sync();
        });
        io.observe(el.parentElement!);
        document.addEventListener("visibilitychange", sync);
        cleanups.push(() => {
          io.disconnect();
          document.removeEventListener("visibilitychange", sync);
        });
        sync();
        el.classList.add("is-ready");
      });

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
      scene?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // the deed is written in the visitor's language
  useEffect(() => {
    langRef.current = lang;
    sceneRef.current?.setLang(lang);
  }, [lang]);

  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />;
}
