"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { markReady } from "@/lib/ready";
import { quietMotion } from "@/lib/scroll";

export default function Loader() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    if (quietMotion()) {
      el.remove();
      document.documentElement.classList.remove("is-loading");
      markReady();
      return;
    }
    const count = el.querySelector<HTMLElement>(".loader-count")!;
    const obj = { v: 0 };
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    const tl = gsap.timeline({ paused: true });

    tl.to(".loader-mark path", { strokeDashoffset: 0, duration: 1.3, ease: "power2.inOut", stagger: 0.12 }, 0)
      .to(obj, { v: 100, duration: 1.4, ease: "power2.inOut", onUpdate: () => (count.textContent = String(Math.round(obj.v)).padStart(3, "0")) }, 0)
      .add(() => {
        document.documentElement.classList.remove("is-loading");
        markReady();
      }, 1.65)
      .to(".loader-inner", { yPercent: -30, autoAlpha: 0, duration: 0.7, ease: "power3.in" }, 1.55)
      .to(".loader-panel", { yPercent: -100, duration: 1.1, ease: "expo.inOut", stagger: { each: 0.1, from: "end" } }, 1.65)
      .set(el, { display: "none" });

    // start once fonts are in (or after 1.2s at most), so the first frame isn't in fallback fonts
    let started = false;
    const go = () => {
      if (started) return;
      started = true;
      tl.play();
    };
    fontsReady.then(go);
    const t = setTimeout(go, 1200);
    // Font loading can stall in Firefox. Only force the curtain open if the page is still locked.
    const failsafe = window.setTimeout(() => {
      if (!document.documentElement.classList.contains("is-loading")) return;
      go();
      document.documentElement.classList.remove("is-loading");
      markReady();
      el.style.display = "none";
    }, 5000);
    return () => {
      clearTimeout(t);
      clearTimeout(failsafe);
      tl.kill();
    };
  }, []);

  return (
    <div className="loader" ref={root} aria-hidden="true">
      <div className="loader-panel" />
      <div className="loader-panel" />
      <div className="loader-inner">
        <svg className="loader-mark" viewBox="0 0 240 120" fill="none">
          {/* hand-drawn PKG monogram */}
          <path d="M28 98V22h26c16 0 26 8.5 26 21.5S70 65 54 65H28" />
          <path d="M98 22v76M98 66l38-44M112 50l28 48" />
          <path d="M212 34c-6-8-15-13-26-13-20 0-34 17-34 39s14 39 34 39c11 0 20-4 26-11V64h-24" />
        </svg>
        <div className="loader-meta">
          <span>P.K Ganesan Documentation</span>
          <span className="loader-count">000</span>
        </div>
      </div>
    </div>
  );
}
