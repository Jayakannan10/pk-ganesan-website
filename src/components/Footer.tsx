"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { footer } from "@/lib/content";
import { onReady } from "@/lib/ready";
import { scrollToSection, quietMotion } from "@/lib/scroll";
import { T } from "./T";

const WORD = "P.K Ganesan";

export default function Footer() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const ctx = gsap.context(() => {});
    const off = onReady(() => {
      if (quietMotion()) return;
      ctx.add(() => {
        const letters = el.querySelectorAll(".wordmark span");
        gsap.from(letters, {
          yPercent: 110,
          duration: 1.05,
          ease: "expo.out",
          stagger: 0.028,
          delay: 0.75,
        });
        const failsafe = window.setTimeout(() => gsap.set(letters, { yPercent: 0 }), 2800);
        ctx.add(() => () => window.clearTimeout(failsafe));
      });
    });
    return () => {
      off();
      ctx.revert();
    };
  }, []);

  return (
    <footer className="footer" ref={ref} data-theme="teal">
      <div className="footer-inner wrap">
        <h2 className="wordmark footer-heading" aria-label={WORD}>
          {[...WORD].map((c, i) => (
            <span key={i} aria-hidden="true" style={{ "--i": i } as CSSProperties}>
              {c === " " ? "\u00a0" : c}
            </span>
          ))}
        </h2>
        <div className="footer-bar">
          <p className="mono footer-tag">
            <T t={footer.tagline} />
          </p>
          <div className="footer-actions">
            <span className="mono footer-meta">© 2026 · Bodinayakanur</span>
            <button className="btn-text" onClick={() => scrollToSection("top")} data-cursor="go">
              <T t={footer.top} /> ↑
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
