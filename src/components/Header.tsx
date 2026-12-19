"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { nav, tel } from "@/lib/content";
import { T } from "./T";
import { setLang, useLang, type Lang } from "@/lib/lang";
import { getLenis, scrollToSection, quietMotion } from "@/lib/scroll";
import { onReady } from "@/lib/ready";

gsap.registerPlugin(ScrollTrigger);

export default function Header() {
  const ref = useRef<HTMLElement>(null);
  const wipe = useRef<HTMLDivElement>(null);
  const lang = useLang();
  const [menu, setMenu] = useState(false);
  const busy = useRef(false);

  // stay fixed in view; flip colours over dark sections
  useEffect(() => {
    const el = ref.current!;
    const ctx = gsap.context(() => {});
    const off = onReady(() => {
      ctx.add(() => {
        if (!quietMotion()) {
          gsap.fromTo(el, { yPercent: -100 }, { yPercent: 0, duration: 1, ease: "expo.out", delay: 0.6 });
          const failsafe = window.setTimeout(() => gsap.set(el, { yPercent: 0 }), 2600);
          ctx.add(() => () => window.clearTimeout(failsafe));
        }
        ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (self) => {
            el.classList.toggle("is-scrolled", self.scroll() > 40);
            el.classList.remove("is-hidden");
          },
        });
        gsap.utils.toArray<HTMLElement>("[data-theme]").forEach((section) => {
          ScrollTrigger.create({
            trigger: section,
            start: "top 36px",
            end: "bottom 36px",
            onToggle: (self) => {
              if (self.isActive) el.dataset.theme = section.dataset.theme;
            },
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
    const lenis = getLenis();
    if (menu) lenis?.stop();
    else lenis?.start();
    document.documentElement.classList.toggle("menu-open", menu);
  }, [menu]);

  const switchLang = (next: Lang) => {
    if (next === lang || busy.current) return;
    if (quietMotion()) {
      setLang(next);
      ScrollTrigger.refresh();
      return;
    }
    busy.current = true;
    const w = wipe.current!;
    w.dataset.word = next === "ta" ? "தமிழ்" : "English";
    gsap
      .timeline({ onComplete: () => void (busy.current = false) })
      .set(w, { display: "flex", clipPath: "inset(100% 0 0 0)" })
      .to(w, { clipPath: "inset(0% 0 0 0)", duration: 0.55, ease: "expo.inOut" })
      .add(() => {
        setLang(next);
        ScrollTrigger.refresh();
      })
      .to(w, { clipPath: "inset(0 0 100% 0)", duration: 0.7, ease: "expo.inOut" }, "+=0.15")
      .set(w, { display: "none" });
  };

  const go = (key: string) => {
    setMenu(false);
    scrollToSection(key);
  };

  return (
    <>
      <header className="header" ref={ref} data-theme="copper">
        <div className="header-inner wrap">
          <button className="brand" onClick={() => go("top")} aria-label="P.K Ganesan Documentation">
            <span className="brand-seal" aria-hidden="true">
              PKG
            </span>
            <span className="brand-name">
              <b>P.K Ganesan</b>
              <small>Documentation</small>
            </span>
          </button>

          <nav className="nav" aria-label="Sections">
            {nav.map((n, i) => (
              <button key={n.key} className="nav-link" onClick={() => go(n.key)}>
                <span className="mono nav-num">0{i + 1}</span>
                <T t={n.label} />
              </button>
            ))}
          </nav>

          <div className="header-actions">
            <div className="lang-switch" role="group" aria-label="Language">
              <span className="lang-thumb" data-pos={lang} aria-hidden="true" />
              <button aria-pressed={lang === "ta"} onClick={() => switchLang("ta")}>
                தமிழ்
              </button>
              <button aria-pressed={lang === "en"} onClick={() => switchLang("en")}>
                EN
              </button>
            </div>
            <a className="header-call" href={tel("97916 18600")} data-cursor="call">
              <span className="pulse" aria-hidden="true" />
              97916 18600
            </a>
            <button className={`burger${menu ? " is-open" : ""}`} aria-expanded={menu} aria-label="Menu" onClick={() => setMenu((m) => !m)}>
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <div className={`menu${menu ? " is-open" : ""}`} aria-hidden={!menu}>
        <nav className="menu-nav wrap">
          {nav.map((n, i) => (
            <button key={n.key} onClick={() => go(n.key)} tabIndex={menu ? 0 : -1} style={{ transitionDelay: menu ? `${0.08 * i + 0.15}s` : "0s" }}>
              <span className="mono">0{i + 1}</span>
              <T t={n.label} />
            </button>
          ))}
        </nav>
        <div className="menu-foot wrap mono">
          <a href={tel("97916 18600")} tabIndex={menu ? 0 : -1}>97916 18600</a>
          <a href={tel("97870 52717")} tabIndex={menu ? 0 : -1}>97870 52717</a>
        </div>
      </div>

      <div className="lang-wipe" ref={wipe} aria-hidden="true" />
    </>
  );
}
