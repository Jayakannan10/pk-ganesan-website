"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { services, contact, wa } from "@/lib/content";
import { useLang } from "@/lib/lang";
import { onReady } from "@/lib/ready";
import { reducedMotion } from "@/lib/scroll";
import type { CardScene } from "./services/CardScene";
import { T } from "./T";

gsap.registerPlugin(ScrollTrigger);

/** Scroll length of the 3D sequence, in viewport heights. */
const STAGE_VH = 3.2; // section is 420vh tall in total

export default function Services() {
  const root = useRef<HTMLElement>(null);
  const repaint = useRef<(() => void) | null>(null);
  const lang = useLang();
  const langRef = useRef(lang);

  useEffect(() => {
    const el = root.current!;
    const ctx = gsap.context(() => {});
    const off = onReady(() => {
      if (reducedMotion()) return;
      ctx.add(() => {
        const mm = gsap.matchMedia();

        // Desktop: a pinned stage where the cards fly in through WebGL, then hand over to the real cards.
        mm.add("(min-width: 900px)", () => {
          const stage = el.querySelector<HTMLElement>(".svc-stage")!;
          const canvas = el.querySelector<HTMLCanvasElement>(".svc-canvas")!;
          const cards = gsap.utils.toArray<HTMLElement>(".svc-card", el);
          let alive = true;
          let progress = 0;
          let scene: CardScene | null = null;
          const cleanups: (() => void)[] = [];

          const tip = el.querySelector<HTMLElement>(".svc-tip")!;
          el.classList.add("svc-3d");

          gsap.from(el.querySelectorAll(".svc-head > *"), {
            autoAlpha: 0,
            y: 26,
            filter: "blur(12px)",
            stagger: 0.12,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top 80%", end: "top 15%", scrub: true },
          });

          const pin = ScrollTrigger.create({
            trigger: el,
            start: "top top",
            end: () => `+=${window.innerHeight * STAGE_VH}`,
            pin: true,
            onUpdate: (self) => {
              progress = self.progress;
              scene?.setProgress(progress);
            },
            // the menu lands where the grid has just formed, so "Services" always shows the services
            onRefresh: (self) => {
              el.dataset.navY = String(Math.round(self.end - 2));
            },
          });

          const fail = () => {
            if (!alive) return;
            el.classList.remove("svc-3d", "is-formed");
            canvas.style.display = "none";
            pin.kill();
            delete el.dataset.navY;
            ScrollTrigger.refresh();
          };

          Promise.all([import("./services/CardScene"), import("./services/paintCard")])
            .then(async ([{ CardScene: Scene }, { paintCard, loadCardFonts }]) => {
              if (!alive) return;
              let s: CardScene;
              try {
                s = new Scene(canvas);
              } catch {
                fail(); // no WebGL: the plain grid stays
                return;
              }
              scene = s;
              // the real cards fade in once every WebGL card has landed in its slot
              s.onFormed = (formed) => el.classList.toggle("is-formed", formed);

              const build = async () => {
                await loadCardFonts(cards);
                if (!alive) return;
                const sr = stage.getBoundingClientRect();
                s.resize(sr.width, sr.height);
                const scale = Math.min(2.4, (window.devicePixelRatio || 1) * 1.25);
                s.setCards(
                  cards.map((c) => {
                    const r = c.getBoundingClientRect();
                    return { face: paintCard(c, scale), w: r.width, h: r.height, x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height / 2 };
                  }),
                );
                s.setProgress(progress);
              };
              await build();
              // the language switch swaps the words on the cards; repaint once the DOM has changed
              repaint.current = () => requestAnimationFrame(() => void build());

              let t: ReturnType<typeof setTimeout> | undefined;
              const ro = new ResizeObserver(() => {
                clearTimeout(t);
                t = setTimeout(() => void build(), 120);
              });
              ro.observe(stage);
              cleanups.push(() => {
                ro.disconnect();
                clearTimeout(t);
              });

              // only animate while the stage is on screen
              let onScreen = false;
              const sync = () => (onScreen && !document.hidden ? s.start() : s.stop());
              const io = new IntersectionObserver(
                ([entry]) => {
                  onScreen = entry.isIntersecting;
                  sync();
                },
                { rootMargin: "250px" },
              );
              io.observe(stage);
              document.addEventListener("visibilitychange", sync);
              cleanups.push(() => {
                io.disconnect();
                document.removeEventListener("visibilitychange", sync);
              });

              // hover, tooltip and click while the cards are still flying in WebGL
              let px = 0;
              let py = 0;
              let downX = 0;
              let downY = 0;
              let hovered = -1;
              const placeTip = () => {
                const sw = stage.clientWidth;
                const sh = stage.clientHeight;
                const tw = tip.offsetWidth;
                const th = tip.offsetHeight;
                const x = Math.min(Math.max(px + 18, 8), sw - tw - 8);
                const y = Math.min(Math.max(py + 18, 8), sh - th - 8);
                tip.style.transform = `translate(${x}px, ${y}px)`;
              };
              s.onHover = (i) => {
                hovered = i;
                stage.style.cursor = i >= 0 ? "pointer" : "";
                if (i < 0) {
                  tip.style.opacity = "0";
                  return;
                }
                const item = services.items[i];
                const l = langRef.current;
                const other = l === "ta" ? "en" : "ta";
                tip.querySelector("[data-c]")!.textContent = `${String(i + 1).padStart(2, "0")} · ${services.label[l]}`;
                tip.querySelector("[data-t]")!.textContent = item.name[l];
                tip.querySelector("[data-s]")!.textContent = `${item.name[other]} · ${services.ask[l]} ↗`;
                tip.style.opacity = "1";
                placeTip();
              };
              const onMove = (e: PointerEvent) => {
                const r = stage.getBoundingClientRect();
                px = e.clientX - r.left;
                py = e.clientY - r.top;
                s.setPointer({ x: (px / r.width) * 2 - 1, y: -(py / r.height) * 2 + 1 });
                if (hovered >= 0) placeTip();
              };
              const onLeave = () => s.setPointer(null);
              const onDown = (e: PointerEvent) => {
                downX = e.clientX;
                downY = e.clientY;
              };
              const onUp = (e: PointerEvent) => {
                if (hovered < 0 || el.classList.contains("is-formed")) return;
                if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 6) return;
                window.open(cards[hovered].getAttribute("href")!, "_blank", "noopener,noreferrer");
              };
              stage.addEventListener("pointermove", onMove);
              stage.addEventListener("pointerleave", onLeave);
              stage.addEventListener("pointerdown", onDown);
              stage.addEventListener("pointerup", onUp);
              cleanups.push(() => {
                stage.removeEventListener("pointermove", onMove);
                stage.removeEventListener("pointerleave", onLeave);
                stage.removeEventListener("pointerdown", onDown);
                stage.removeEventListener("pointerup", onUp);
                stage.style.cursor = "";
                tip.style.opacity = "0";
              });
            })
            .catch(fail);

          return () => {
            alive = false;
            repaint.current = null;
            cleanups.forEach((f) => f());
            scene?.dispose();
            scene = null;
            el.classList.remove("svc-3d", "is-formed");
            delete el.dataset.navY;
            canvas.style.display = "";
          };
        });

        // Phones: no pin; each card arrives from the depth with a full turn as it scrolls in.
        mm.add("(max-width: 899px)", () => {
          gsap.utils.toArray<HTMLElement>(".svc-card", el).forEach((card, i) => {
            gsap.fromTo(
              card,
              { rotationY: i % 2 ? 360 : -360, z: -520, scale: 0.6, autoAlpha: 0, transformPerspective: 1100 },
              {
                rotationY: 0,
                z: 0,
                scale: 1,
                autoAlpha: 1,
                ease: "power2.out",
                scrollTrigger: { trigger: card, start: "top 98%", end: "top 58%", scrub: true },
              },
            );
          });
        });
      });
    });
    return () => {
      off();
      ctx.revert();
    };
  }, []);

  useEffect(() => {
    langRef.current = lang;
    repaint.current?.();
  }, [lang]);

  return (
    <section className="services" data-section="services" data-theme="copper" ref={root}>
      <div className="svc-stage">
        <canvas className="svc-canvas" aria-hidden="true" />
        <div className="svc-tip" aria-hidden="true">
          <span data-c="" className="svc-tip-c mono" />
          <span data-t="" className="svc-tip-t" />
          <span data-s="" className="svc-tip-s" />
        </div>
        <header className="svc-head">
          <div className="sec-head">
            <span className="mono sec-num">02</span>
            <span className="mono sec-label">
              <T t={services.label} />
            </span>
          </div>
          <h2 className="display svc-title">
            <T t={services.title} />
          </h2>
          <p className="lead svc-lead">
            <T t={services.lead} />
          </p>
        </header>

        <div className="svc-grid">
          {services.items.map((s, i) => {
            const msg = lang === "ta" ? `வணக்கம், ${s.name.ta} பற்றி தெரிந்துகொள்ள வேண்டும்.` : `Hello, I'd like to ask about a ${s.name.en.toLowerCase()}.`;
            const num = String(i + 1).padStart(2, "0");
            return (
              <a key={i} className="svc-card" href={wa(contact.whatsapp, msg)} target="_blank" rel="noopener noreferrer" data-cursor="whatsapp">
                <span className="svc-card-foil" aria-hidden="true" />
                <span className="svc-card-corners" aria-hidden="true" />
                <span className="svc-card-top mono">
                  <span className="svc-card-num">{num}</span>
                  <span className="svc-card-tag">P.K G · DOCS</span>
                  <span className="svc-card-arrow" aria-hidden="true">
                    ↗
                  </span>
                </span>
                <span className="svc-card-ghost" aria-hidden="true">
                  {num}
                </span>
                <span className="svc-card-seal" aria-hidden="true">
                  PKG
                </span>
                <span className="svc-card-body">
                  <span className="svc-card-name">
                    <span className="l-ta" lang="ta">
                      {s.name.ta}
                    </span>
                    <span className="l-en" lang="en">
                      {s.name.en}
                    </span>
                  </span>
                  <span className="svc-card-sub mono">
                    <span className="l-ta">{s.name.en}</span>
                    <span className="l-en">{s.name.ta}</span>
                  </span>
                  <span className="svc-card-desc">
                    <T t={s.desc} />
                  </span>
                </span>
                <span className="svc-card-cta">
                  <T t={services.ask} />
                  <span aria-hidden="true">↗</span>
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
