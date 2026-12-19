"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { process as proc } from "@/lib/content";
import { onReady } from "@/lib/ready";
import { getLenis, quietMotion } from "@/lib/scroll";
import { T } from "./T";

gsap.registerPlugin(ScrollTrigger);

const ACCENTS = ["teal", "vermillion", "copper", "teal"];
/** share of the pin spent turning sheets; the rest is a short rest on the last step */
const TRAVEL = 0.9;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * Seyalmurai — a register of deed sheets, one screen.
 * The section pins; each step is a sheet on a stacked deck. Scrolling turns the
 * front sheet up and away on its top binding (like a register page) and the next
 * one rises into place. The step list on the side tracks and jumps to any step.
 */
export default function Process() {
  const root = useRef<HTMLElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);
  const [still, setStill] = useState(false);
  const n = proc.steps.length;

  useEffect(() => {
    const el = root.current!;
    const cards = gsap.utils.toArray<HTMLElement>(".seq-card", el);
    const fill = el.querySelector<HTMLElement>(".seq-rail-fill")!;
    const ctx = gsap.context(() => {});

    // Pose every sheet for deck position p (0 … n-1, fractional while turning).
    const pose = (p: number) => {
      cards.forEach((c, i) => {
        const d = i - p;
        if (d >= 0) {
          // waiting in the deck, stacked and peeking above the front sheet
          const k = Math.min(d, 3);
          gsap.set(c, {
            y: -k * 18,
            z: -k * 70,
            rotationX: 0,
            scale: 1 - k * 0.045,
            autoAlpha: d > 3 ? 0 : 1, // opaque: depth reads through stacking, never see-through
            zIndex: 10 - i,
          });
        } else {
          // turned: hinged at the top, the sheet swings up toward the viewer and away
          const e = clamp01(-d);
          gsap.set(c, {
            y: -e * 70,
            z: e * 60,
            rotationX: e * 96,
            scale: 1,
            autoAlpha: 1 - smooth(0.45, 0.95, e),
            zIndex: 20 + i,
          });
        }
      });
      fill.style.transform = `scaleY(${p / (n - 1)})`;
      setActive(Math.min(n - 1, Math.round(p)));
    };
    if (quietMotion()) {
      setStill(true);
    } else {
      pose(0);
    }

    const off = onReady(() => {
      if (quietMotion()) {
        gsap.set(cards, { clearProps: "all" });
        setStill(true);
        return;
      }
      ctx.add(() => {
        stRef.current = ScrollTrigger.create({
          trigger: el,
          start: "top top",
          end: () => `+=${window.innerHeight * 0.8 * (n - 1)}`,
          pin: true,
          pinType: "fixed",
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const q = clamp01(self.progress / TRAVEL) * (n - 1);
            const k = Math.min(n - 2, Math.floor(q));
            // each turn eases in and out, so every sheet settles before the next turns
            pose(k + smooth(0.12, 0.88, q - k));
          },
        });
      });
    });
    return () => {
      off();
      stRef.current = null;
      ctx.revert();
    };
  }, [n]);

  const go = (i: number) => {
    const st = stRef.current;
    if (!st) return setActive(i);
    const y = st.start + (i / (n - 1)) * TRAVEL * (st.end - st.start);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 1.1 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  return (
    <section className={`process section${still ? " is-still" : ""}`} data-section="process" data-theme="teal" ref={root}>
      <div className="wrap seq">
        <div className="seq-side">
          <div className="sec-head">
            <span className="mono sec-num">03</span>
            <span className="mono sec-label">
              <T t={proc.label} />
            </span>
          </div>
          <h2 className="display seq-title" data-split>
            <T t={proc.title} split />
          </h2>
          <div className="seq-steps">
            <span className="seq-rail" aria-hidden="true">
              <span className="seq-rail-fill" />
            </span>
            {proc.steps.map((s, i) => (
              <button
                key={i}
                type="button"
                className={`seq-step is-${ACCENTS[i]}${i === active ? " is-active" : ""}${i < active ? " is-done" : ""}`}
                onClick={() => go(i)}
                aria-current={i === active ? "step" : undefined}
                data-cursor="go"
              >
                <span className="mono seq-step-num">0{i + 1}</span>
                <span className="seq-step-name">
                  <T t={s.name} />
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="seq-deck">
          {proc.steps.map((s, i) => {
            const num = String(i + 1).padStart(2, "0");
            return (
              <article key={i} className={`seq-card is-${ACCENTS[i]}`} aria-hidden={!still && i !== active}>
                <span className="svc-card-corners" aria-hidden="true" />
                <div className="seq-card-top mono">
                  <span className="seq-card-num">{num}</span>
                  <span className="seq-card-tag">
                    <T t={proc.label} />
                  </span>
                  <span className="seq-card-of">/ 0{n}</span>
                </div>
                <span className="seq-card-ghost" aria-hidden="true">
                  {num}
                </span>
                <div className="seq-card-body">
                  <h3 className="seq-card-name">
                    <T t={s.name} />
                  </h3>
                  <p className="seq-card-desc">
                    <T t={s.desc} />
                  </p>
                </div>
                <div className="seq-card-foot mono" aria-hidden="true">
                  <span className="seq-card-line" />
                  <span>
                    0{i + 1} → 0{n}
                  </span>
                </div>
                <span className="svc-card-seal" aria-hidden="true">
                  PKG
                </span>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
