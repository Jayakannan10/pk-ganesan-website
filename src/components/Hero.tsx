"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { hero, services } from "@/lib/content";
import { T } from "./T";
import { heroBus } from "./hero/bus";
import { onReady } from "@/lib/ready";
import { scrollToSection, reducedMotion } from "@/lib/scroll";
import Magnetic from "./Magnetic";

gsap.registerPlugin(ScrollTrigger);

// three.js is only fetched in the browser, in its own chunk
const HeroCanvas = dynamic(() => import("./hero/HeroCanvas"), { ssr: false });

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const reduced = reducedMotion();
    const ctx = gsap.context(() => {
      if (!reduced) {
        gsap.set(".hero-copy .wi", { yPercent: 120 });
        gsap.set([".hero-eyebrow", ".hero-sub", ".hero-ctas", ".hero-foot"], { autoAlpha: 0, y: 24 });
      }

      // The pinned scroll story: copy out → stamp comes down → deed sent on its way.
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: () => `+=${window.innerHeight * 2.1}`,
          pin: true,
          pinType: "fixed",
          invalidateOnRefresh: true,
          scrub: reduced ? true : 0.6,
          onUpdate: (self) => {
            heroBus.progress = self.progress;
            el.style.setProperty("--hp", self.progress.toFixed(4));
          },
        },
      });
      tl.to(".hero-copy", { yPercent: -18, autoAlpha: 0, duration: 0.16 }, 0.02)
        .to(".hero-foot", { autoAlpha: 0, duration: 0.08 }, 0)
        .fromTo(".beat-1", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.1 }, 0.26)
        .to(".beat-1", { autoAlpha: 0, y: -40, duration: 0.1 }, 0.56)
        .fromTo(".beat-2", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.1 }, 0.72)
        .to({}, { duration: 0.18 }, 0.82);
    }, el);

    const off = onReady(() => {
      if (reduced) {
        heroBus.intro = 1;
        return;
      }
      gsap.to(heroBus, { intro: 1, duration: 2.8, ease: "power1.inOut", delay: 0.15 });
      const intro = gsap.timeline({ delay: 0.35 });
      intro
        .to(".hero-eyebrow", { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out" }, 0)
        .to(".hero-copy .wi", { yPercent: 0, duration: 1.3, ease: "expo.out", stagger: 0.05 }, 0.1)
        .to(".hero-sub", { autoAlpha: 1, y: 0, duration: 1, ease: "power3.out" }, 0.55)
        .to(".hero-ctas", { autoAlpha: 1, y: 0, duration: 1, ease: "power3.out" }, 0.7)
        .to(".hero-foot", { autoAlpha: 1, y: 0, duration: 1, ease: "power3.out" }, 0.9);
      ctx.add(() => intro);
      // If the intro stalls in Firefox, show the hero copy anyway.
      const failsafe = window.setTimeout(() => {
        gsap.set([".hero-eyebrow", ".hero-sub", ".hero-ctas", ".hero-foot"], { autoAlpha: 1, y: 0 });
        gsap.set(".hero-copy .wi", { yPercent: 0 });
      }, 2600);
      ctx.add(() => () => window.clearTimeout(failsafe));
    });

    return () => {
      off();
      ctx.revert();
    };
  }, []);

  const ticker = services.items.map((s) => s.name);

  return (
    <section className="hero" data-section="top" data-theme="copper" ref={root}>
      <div className="hero-lamp" aria-hidden="true" />
      <div className="hero-foil" aria-hidden="true" />
      <HeroCanvas />
      <div className="hero-grain" aria-hidden="true" />

      <div className="hero-copy wrap">
        <p className="hero-eyebrow mono">
          <span className="dot" />
          <T t={hero.eyebrow} />
        </p>
        <h1 className="hero-title">
          <T t={hero.title} split />
        </h1>
        <p className="hero-sub">
          <T t={hero.sub} />
        </p>
        <div className="hero-ctas">
          <Magnetic>
            <button className="btn btn-light" onClick={() => scrollToSection("contact")}>
              <T t={hero.ctaPrimary} />
              <span className="btn-arrow" aria-hidden="true">↘</span>
            </button>
          </Magnetic>
          <button className="btn-text" onClick={() => scrollToSection("services")}>
            <T t={hero.ctaSecondary} />
          </button>
        </div>
      </div>

      <div className="hero-beat beat-1 wrap" aria-hidden="true">
        <span className="mono beat-num">01 — 02</span>
        <p className="beat-text">
          <T t={hero.beatOne} />
        </p>
      </div>
      <div className="hero-beat beat-2 wrap" aria-hidden="true">
        <span className="mono beat-num">02 — 02</span>
        <p className="beat-text">
          <T t={hero.beatTwo} />
        </p>
      </div>

      <div className="hero-foot">
        <div className="hero-scroll mono">
          <span className="hero-scroll-line" />
          <T t={hero.scroll} />
        </div>
        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            {[0, 1].map((k) => (
              <div className="ticker-group" key={k}>
                {ticker.map((n, i) => (
                  <span key={i}>
                    <T t={n} />
                    <i />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="hero-progress" aria-hidden="true">
        <span />
      </div>
    </section>
  );
}
