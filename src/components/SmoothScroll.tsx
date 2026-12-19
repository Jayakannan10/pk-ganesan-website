"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { registerLenis, reducedMotion } from "@/lib/scroll";
import { onReady } from "@/lib/ready";

gsap.registerPlugin(ScrollTrigger);

/**
 * Smooth, weighted scrolling (Lenis) driving GSAP's ScrollTrigger from the same ticker,
 * plus the site-wide reveal vocabulary:
 *   data-split   masked word-by-word rise (per language)
 *   data-reveal  soft fade/rise
 *   data-rule    hairline drawn left to right
 *   data-count   number counts up to its value
 */
export default function SmoothScroll() {
  useEffect(() => {
    const reduced = reducedMotion();
    let lenis: Lenis | null = null;
    const tick = (t: number) => lenis?.raf(t * 1000);

    if (!reduced) {
      lenis = new Lenis({
        duration: 1.35,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        wheelMultiplier: 0.95,
        touchMultiplier: 1.3,
      });
      lenis.stop();
      registerLenis(lenis);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {});
    const off = onReady(() => {
      lenis?.start();
      if (reduced) return;
      ctx.add(() => {
        gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
          el.querySelectorAll<HTMLElement>(".l-ta, .l-en").forEach((group) => {
            gsap.from(group.querySelectorAll(".wi"), {
              yPercent: 118,
              rotate: 3,
              duration: 1.15,
              ease: "expo.out",
              stagger: 0.045,
              scrollTrigger: { trigger: el, start: "top 86%" },
            });
          });
        });

        gsap.set("[data-reveal]", { autoAlpha: 0 });
        ScrollTrigger.batch("[data-reveal]", {
          start: "top 90%",
          once: true,
          onEnter: (els) =>
            gsap.fromTo(
              els,
              { autoAlpha: 0, y: 52, filter: "blur(12px)" },
              { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 1.2, ease: "power3.out", stagger: 0.09, overwrite: true },
            ),
        });

        gsap.utils.toArray<HTMLElement>("[data-rule]").forEach((el) => {
          gsap.fromTo(
            el,
            { scaleX: 0 },
            { scaleX: 1, transformOrigin: "left center", duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 92%" } },
          );
        });

        gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
          const target = Number(el.dataset.count);
          const obj = { v: 0 };
          el.textContent = "0";
          gsap.to(obj, {
            v: target,
            duration: 2.2,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 85%" },
            onUpdate: () => (el.textContent = String(Math.round(obj.v))),
          });
        });
      });
      // Other sections add their pins in this same tick. Once they have, measure every trigger in
      // document order, so anything below a pinned section accounts for the space the pin adds.
      requestAnimationFrame(() => {
        ScrollTrigger.sort((a: ScrollTrigger, b: ScrollTrigger) => {
          const ea = a.trigger as Element | undefined;
          const eb = b.trigger as Element | undefined;
          if (!ea && !eb) return 0;
          if (!ea) return 1;
          if (!eb) return -1;
          if (ea === eb) return (b.pin ? 1 : 0) - (a.pin ? 1 : 0);
          return ea.compareDocumentPosition(eb) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
        });
        ScrollTrigger.refresh();
      });
    });

    // fonts change line heights; measure again once they are in
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      off();
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis?.destroy();
      registerLenis(null);
    };
  }, []);

  return null;
}
