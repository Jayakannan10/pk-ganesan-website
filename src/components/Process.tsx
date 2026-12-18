"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { process as proc } from "@/lib/content";
import { onReady } from "@/lib/ready";
import { reducedMotion } from "@/lib/scroll";
import { T } from "./T";

gsap.registerPlugin(ScrollTrigger);

export default function Process() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const n = proc.steps.length;

  useEffect(() => {
    const el = root.current!;
    const ctx = gsap.context(() => {});
    const off = onReady(() => {
      if (reducedMotion()) return;
      ctx.add(() => {
        const mm = gsap.matchMedia();
        mm.add("(min-width: 900px)", () => {
          const fill = el.querySelector<HTMLElement>(".proc-rail span")!;
          ScrollTrigger.create({
            trigger: el,
            start: "top top",
            end: () => `+=${window.innerHeight * 1.25}`,
            pin: true,
            scrub: true,
            onUpdate: (self) => {
              fill.style.transform = `scaleY(${self.progress})`;
              // centre each step on its share of the scroll, so the last one
              // lands just before the pin releases instead of holding still
              setActive(Math.min(n - 1, Math.round(self.progress * (n - 1))));
            },
            onLeaveBack: () => setActive(0),
          });
        });
        mm.add("(max-width: 899px)", () => {
          setActive(-1);
          gsap.utils.toArray<HTMLElement>(".proc-step").forEach((s) =>
            gsap.from(s, { autoAlpha: 0, x: -30, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: s, start: "top 88%" } }),
          );
        });
      });
    });
    return () => {
      off();
      ctx.revert();
    };
  }, [n]);

  return (
    <section className="process section" data-section="process" data-theme="jade" ref={root}>
      <div className="wrap proc-inner">
        <div className="proc-left">
          <header className="sec-head">
            <span className="mono sec-num">03</span>
            <span className="mono sec-label">
              <T t={proc.label} />
            </span>
          </header>
          <h2 className="display" data-split>
            <T t={proc.title} split />
          </h2>
          <div className="proc-dial" aria-hidden="true">
            <span className="proc-dial-col" style={{ transform: `translateY(${-Math.max(0, active)}em)` }}>
              {proc.steps.map((_, i) => (
                <span key={i}>0{i + 1}</span>
              ))}
            </span>
            <span className="proc-dial-of mono">/ 0{n}</span>
          </div>
        </div>

        <div className="proc-right">
          <div className="proc-rail" aria-hidden="true">
            <span />
          </div>
          <ol className="proc-list">
            {proc.steps.map((s, i) => (
              <li key={i} className={`proc-step${active === -1 || i === active ? " is-active" : ""}${i < active ? " is-done" : ""}`}>
                <span className="proc-step-num mono">0{i + 1}</span>
                <div>
                  <h3>
                    <T t={s.name} />
                  </h3>
                  <p>
                    <T t={s.desc} />
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
