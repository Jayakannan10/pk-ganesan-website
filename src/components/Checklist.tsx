"use client";

import { useEffect, useState } from "react";
import { checklist } from "@/lib/content";
import { T } from "./T";

const KEY = "pkg-checklist";

export default function Checklist() {
  const n = checklist.items.length;
  const [done, setDone] = useState<boolean[]>(() => Array(n).fill(false));

  // restore after hydration (localStorage doesn't exist on the server)
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(saved) && saved.length === n) setDone(saved.map(Boolean));
    } catch {}
  }, [n]);

  const update = (next: boolean[]) => {
    setDone(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  };

  const count = done.filter(Boolean).length;
  const C = 2 * Math.PI * 52;

  return (
    <section className="checklist section" data-section="checklist" data-theme="ruby">
      <div className="wrap check-grid">
        <div className="check-left">
          <header className="sec-head">
            <span className="mono sec-num">04</span>
            <span className="mono sec-label">
              <T t={checklist.label} />
            </span>
          </header>
          <h2 className="display" data-split>
            <T t={checklist.title} split />
          </h2>
          <p className="lead" data-reveal>
            <T t={checklist.lead} />
          </p>

          <div className="check-meter" data-reveal>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <defs>
                <linearGradient id="meter-mix" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#12b39a" />
                  <stop offset="0.52" stopColor="#ffa62b" />
                  <stop offset="1" stopColor="#e8364f" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="52" className="track" />
              <circle cx="60" cy="60" r="52" className="fill" stroke="url(#meter-mix)" strokeDasharray={C} strokeDashoffset={C * (1 - count / n)} />
            </svg>
            <div className="check-meter-text">
              <b>
                {count}/{n}
              </b>
              <span className="mono">
                <T t={checklist.ready} />
              </span>
            </div>
            <div className="check-meter-side">
              <p className="mono">
                <T t={checklist.hint} />
              </p>
              {count > 0 && (
                <button className="btn-text small" onClick={() => update(Array(n).fill(false))}>
                  <T t={checklist.reset} />
                </button>
              )}
            </div>
          </div>
        </div>

        <ul className="check-list">
          {checklist.items.map((item, i) => (
            <li key={i} data-reveal>
              <button
                className={`check-item${done[i] ? " is-done" : ""}`}
                aria-pressed={done[i]}
                data-cursor="tick"
                onClick={() => update(done.map((d, j) => (j === i ? !d : d)))}
              >
                <span className="check-box" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M4 12.5l5 5L20 6.5" />
                  </svg>
                </span>
                <span className="check-num mono">{String(i + 1).padStart(2, "0")}</span>
                <span className="check-text">
                  <T t={item} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
