"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { footer } from "@/lib/content";
import { onReady } from "@/lib/ready";
import { scrollToSection, reducedMotion } from "@/lib/scroll";
import { T } from "./T";

gsap.registerPlugin(ScrollTrigger);

const WORD = "P.K Ganesan";

export default function Footer() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const ctx = gsap.context(() => {});
    const off = onReady(() => {
      if (reducedMotion()) return;
      ctx.add(() => {
        gsap.from(el.querySelectorAll(".wordmark span"), {
          yPercent: 105,
          duration: 1.4,
          ease: "expo.out",
          stagger: 0.035,
          scrollTrigger: { trigger: el.querySelector(".wordmark"), start: "top 95%" },
        });
      });
    });
    return () => {
      off();
      ctx.revert();
    };
  }, []);

  return (
    <footer className="footer" ref={ref} data-theme="jade">
      <div className="wrap footer-top">
        <p className="mono">
          <T t={footer.tagline} />
        </p>
        <button className="btn-text" onClick={() => scrollToSection("top")} data-cursor="go">
          <T t={footer.top} /> ↑
        </button>
      </div>
      <div className="wordmark" aria-label={WORD}>
        {[...WORD].map((c, i) => (
          <span key={i} aria-hidden="true" style={{ "--i": i } as CSSProperties}>
            {c === " " ? "\u00a0" : c}
          </span>
        ))}
      </div>
      <div className="wrap footer-bottom mono">
        <span>© 2026 P.K Ganesan Documentation</span>
        <span>Bodinayakanur · Tamil Nadu</span>
      </div>
    </footer>
  );
}
