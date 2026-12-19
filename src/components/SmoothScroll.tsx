"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { registerLenis, quietMotion, reducedMotion } from "@/lib/scroll";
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
    const quiet = quietMotion();
    let lenis: Lenis | null = null;
    const tick = (t: number) => lenis?.raf(t * 1000);
    const recoverTimers = new Set<number>();

    if (!reduced && !quiet) {
      lenis = new Lenis({
        duration: 1.35,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        wheelMultiplier: 0.95,
        touchMultiplier: 1.3,
        smoothWheel: true,
        syncTouch: false,
      });
      lenis.stop();
      registerLenis(lenis);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    // Firefox and some Chromium builds can miss Lenis ticks. Native scroll still has to drive GSAP.
    const onNativeScroll = () => ScrollTrigger.update();
    window.addEventListener("scroll", onNativeScroll, { passive: true });

    const refreshTriggers = () => {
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
    };

    const inView = (el: Element) => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      return r.bottom > 24 && r.top < vh - 24;
    };

    const recoverEl = (el: HTMLElement) => {
      if (!inView(el)) return;
      if (el.hasAttribute("data-reveal") && Number(getComputedStyle(el).opacity) < 0.05) {
        gsap.to(el, { autoAlpha: 1, y: 0, duration: 0.55, ease: "power3.out", overwrite: "auto" });
      }
      if (el.hasAttribute("data-split")) {
        el.querySelectorAll<HTMLElement>(".wi").forEach((word) => {
          const y = Number(gsap.getProperty(word, "yPercent"));
          if (y > 20) gsap.to(word, { yPercent: 0, rotate: 0, duration: 0.55, ease: "power3.out", overwrite: "auto" });
        });
      }
      if (el.hasAttribute("data-rule") && Number(gsap.getProperty(el, "scaleX")) < 0.05) {
        gsap.to(el, { scaleX: 1, duration: 0.6, ease: "power2.out", overwrite: "auto" });
      }
      if (el.classList.contains("contact-tile") && Number(getComputedStyle(el).opacity) < 0.05) {
        gsap.to(el, { autoAlpha: 1, y: 0, rotateY: 0, duration: 0.55, ease: "power3.out", overwrite: "auto" });
      }
      if (el.classList.contains("svc-card") && !el.closest(".svc-3d") && Number(getComputedStyle(el).opacity) < 0.05) {
        gsap.to(el, { autoAlpha: 1, rotationY: 0, z: 0, scale: 1, duration: 0.55, ease: "power3.out", overwrite: "auto" });
      }
    };

    const recoverInView = () => {
      document
        .querySelectorAll<HTMLElement>("[data-reveal], [data-split], [data-rule], .contact-tile, .svc-card")
        .forEach(recoverEl);
    };

    const watch = (el: HTMLElement) => {
      const io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          const id = window.setTimeout(() => recoverEl(el), 1100);
          recoverTimers.add(id);
        },
        { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
      );
      io.observe(el);
      return () => io.disconnect();
    };

    const ctx = gsap.context(() => {});
    const stops: Array<() => void> = [];
    const off = onReady(() => {
      lenis?.start();
      if (quiet) {
        gsap.set("[data-reveal], [data-split] .wi, [data-rule], .contact-tile, .svc-card", { clearProps: "all" });
        requestAnimationFrame(refreshTriggers);
        return;
      }
      ctx.add(() => {
        gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
          el.querySelectorAll<HTMLElement>(".l-ta, .l-en").forEach((group) => {
            gsap.from(group.querySelectorAll(".wi"), {
              yPercent: 118,
              rotate: 3,
              duration: 1.15,
              ease: "expo.out",
              stagger: 0.045,
              scrollTrigger: { trigger: el, start: "top 86%", once: true },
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
              { autoAlpha: 0, y: 52 },
              { autoAlpha: 1, y: 0, duration: 1.2, ease: "power3.out", stagger: 0.09, overwrite: true },
            ),
        });

        gsap.utils.toArray<HTMLElement>("[data-rule]").forEach((el) => {
          gsap.fromTo(
            el,
            { scaleX: 0 },
            { scaleX: 1, transformOrigin: "left center", duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 92%", once: true } },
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
            scrollTrigger: { trigger: el, start: "top 85%", once: true },
            onUpdate: () => (el.textContent = String(Math.round(obj.v))),
          });
        });

        document
          .querySelectorAll<HTMLElement>("[data-reveal], [data-split], [data-rule], .contact-tile, .svc-card")
          .forEach((el) => stops.push(watch(el)));
      });
      // Other sections add their pins in this same tick. Once they have, measure every trigger in
      // document order, so anything below a pinned section accounts for the space the pin adds.
      requestAnimationFrame(refreshTriggers);
      window.setTimeout(refreshTriggers, 250);
      window.setTimeout(refreshTriggers, 800);
      const recoverId = window.setTimeout(recoverInView, 1800);
      recoverTimers.add(recoverId);
    });

    document.fonts?.ready.then(refreshTriggers);
    window.addEventListener("load", refreshTriggers);
    window.addEventListener("resize", refreshTriggers);
    window.addEventListener("orientationchange", refreshTriggers);

    return () => {
      off();
      ctx.revert();
      stops.forEach((fn) => fn());
      recoverTimers.forEach((id) => window.clearTimeout(id));
      gsap.ticker.remove(tick);
      window.removeEventListener("scroll", onNativeScroll);
      window.removeEventListener("load", refreshTriggers);
      window.removeEventListener("resize", refreshTriggers);
      window.removeEventListener("orientationchange", refreshTriggers);
      lenis?.destroy();
      registerLenis(null);
    };
  }, []);

  return null;
}
