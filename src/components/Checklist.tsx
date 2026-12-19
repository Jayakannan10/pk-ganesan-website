"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Bi } from "@/lib/content";
import { checklist } from "@/lib/content";
import { onReady } from "@/lib/ready";
import { getLenis, quietMotion } from "@/lib/scroll";
import { T } from "./T";

gsap.registerPlugin(ScrollTrigger);

/** Turn 10th / 12th into 10<sup>th</sup> for both languages. */
function withOrdinals(text: string): ReactNode {
  const parts = text.split(/(\d+)(th|st|nd|rd)/gi);
  if (parts.length === 1) return text;
  return parts.map((part, i) => {
    if (i % 3 === 1) {
      const suffix = parts[i + 1] ?? "";
      return (
        <Fragment key={i}>
          {part}
          <sup className="bring-ord">{suffix}</sup>
        </Fragment>
      );
    }
    if (i % 3 === 2) return null;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function ItemText({ t }: { t: Bi }) {
  const needsOrd = /\d+(th|st|nd|rd)/i.test(t.ta) || /\d+(th|st|nd|rd)/i.test(t.en);
  if (!needsOrd) return <T t={t} />;
  return (
    <>
      <span className="l-ta" lang="ta">
        {withOrdinals(t.ta)}
      </span>
      <span className="l-en" lang="en">
        {withOrdinals(t.en)}
      </span>
    </>
  );
}

/**
 * What to bring — one screen. The deed types are tabs and one list shows at a time, so a
 * card never sits on top of another. On desktop the section pins and scrolling steps
 * through the deed types; on touch screens the tabs are tapped.
 */
export default function Checklist() {
  const root = useRef<HTMLElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);
  const groups = checklist.groups;
  const n = groups.length;

  useEffect(() => {
    const el = root.current!;
    const ctx = gsap.context(() => {});
    const off = onReady(() => {
      if (quietMotion()) return;
      ctx.add(() => {
        const mm = gsap.matchMedia();
        mm.add("(min-width: 900px) and (min-height: 600px)", () => {
          stRef.current = ScrollTrigger.create({
            trigger: el,
            start: "top top",
            end: () => `+=${window.innerHeight * 0.7 * n}`,
            pin: true,
            pinType: "fixed",
            invalidateOnRefresh: true,
            onUpdate: (self) => setActive(Math.min(n - 1, Math.floor(self.progress * n))),
          });
          return () => {
            stRef.current = null;
          };
        });
      });
    });
    return () => {
      off();
      ctx.revert();
    };
  }, [n]);

  const go = (i: number) => {
    const st = stRef.current;
    if (!st) return setActive(i);
    const y = st.start + ((i + 0.5) / n) * (st.end - st.start);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 1 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  return (
    <section className="checklist section" data-section="checklist" data-theme="vermillion" ref={root}>
      <div className="wrap bring">
        <header className="bring-head">
          <div className="sec-head">
            <span className="mono sec-num">04</span>
            <span className="mono sec-label">
              <T t={checklist.label} />
            </span>
          </div>
          <h2 className="display bring-title" data-split>
            <T t={checklist.title} split />
          </h2>
          <p className="lead bring-lead" data-reveal>
            <T t={checklist.lead} />
          </p>
          <div className="bring-tabs" role="tablist">
            {groups.map((group, gi) => (
              <button
                key={group.id}
                type="button"
                role="tab"
                id={`bring-tab-${group.id}`}
                aria-selected={gi === active}
                aria-controls={`bring-panel-${group.id}`}
                className={`bring-tab${gi === active ? " is-active" : ""}`}
                data-acc={gi % 3}
                onClick={() => go(gi)}
                data-cursor="go"
              >
                <span className="mono bring-tab-num">{String(gi + 1).padStart(2, "0")}</span>
                <span className="bring-tab-name">
                  <T t={group.title} />
                </span>
              </button>
            ))}
          </div>
        </header>

        <div className="bring-view">
          {groups.map((group, gi) => (
            <article
              key={group.id}
              id={`bring-panel-${group.id}`}
              role="tabpanel"
              aria-labelledby={`bring-tab-${group.id}`}
              className={`bring-card is-${group.id}${gi === active ? " is-active" : ""}`}
              data-acc={gi % 3}
            >
              <span className="bring-card-corners" aria-hidden="true" />
              <div className="bring-card-left">
                <span className="mono bring-card-num">
                  {String(gi + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                </span>
                <h3 className="bring-card-title">
                  <T t={group.title} />
                </h3>
              </div>
              <ul className="bring-card-list">
                {group.items.map((item, i) => (
                  <li key={i} className="bring-row" style={{ "--r": i } as CSSProperties}>
                    <span className="mono bring-row-num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="bring-row-text">
                      <ItemText t={item} />
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
