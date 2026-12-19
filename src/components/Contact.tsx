"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { contact, tel, wa } from "@/lib/content";
import { onReady } from "@/lib/ready";
import { reducedMotion } from "@/lib/scroll";
import { T } from "./T";

gsap.registerPlugin(ScrollTrigger);

function isOpenNow() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const mins = Number(get("hour")) * 60 + Number(get("minute"));
  return get("weekday") !== "Sun" && mins >= 9 * 60 + 30 && mins < 20 * 60;
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
  };

  return (
    <button className={`chip${copied ? " is-copied" : ""}`} onClick={copy} data-cursor="copy">
      <span className="chip-a">
        <T t={contact.copy} />
      </span>
      <span className="chip-b" aria-live="polite">
        {copied ? <T t={contact.copied} /> : null}
      </span>
    </button>
  );
}

export default function Contact() {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const check = () => setOpen(isOpenNow());
    check();
    const t = setInterval(check, 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const el = root.current!;
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {});
    const off = onReady(() => {
      ctx.add(() => {
        gsap.utils.toArray<HTMLElement>(".contact-tile", el).forEach((tile, i) => {
          gsap.from(tile, {
            autoAlpha: 0,
            y: 56,
            rotateY: i % 2 ? -12 : 12,
            filter: "blur(12px)",
            duration: 1.15,
            ease: "expo.out",
            scrollTrigger: { trigger: tile, start: "top 88%" },
          });
        });
      });
    });
    return () => {
      off();
      ctx.revert();
    };
  }, []);

  return (
    <section className="contact section" data-section="contact" data-theme="copper" ref={root}>
      <div className="wrap">
        <header className="sec-head">
          <span className="mono sec-num">05</span>
          <span className="mono sec-label">
            <T t={contact.label} />
          </span>
          <span className="rule" data-rule />
        </header>

        <h2 className="display contact-title" data-split>
          <T t={contact.title} split />
        </h2>

        <div className="contact-grid">
          {contact.people.map((p, i) => (
            <article className="contact-tile contact-person" key={i}>
              <span className="svc-card-corners" aria-hidden="true" />
              <h3 className="contact-person-name">
                <T t={p.name} />
              </h3>
              <div className="contact-tile-v">
                {p.phones.map((ph) => (
                  <div className="ledger-phone" key={ph}>
                    <a href={tel(ph)} className="big-link contact-phone" data-cursor="call">
                      {ph}
                    </a>
                    <CopyButton value={ph} />
                  </div>
                ))}
              </div>
            </article>
          ))}

          <article className="contact-tile">
            <span className="svc-card-corners" aria-hidden="true" />
            <span className="mono contact-tile-k">WhatsApp</span>
            <div className="contact-tile-v">
              <div className="ledger-phone">
                <a href={wa(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="big-link" data-cursor="whatsapp">
                  {contact.whatsapp}
                </a>
                <CopyButton value={contact.whatsapp} />
              </div>
            </div>
          </article>

          <article className="contact-tile contact-tile-wide">
            <span className="svc-card-corners" aria-hidden="true" />
            <span className="mono contact-tile-k">
              <T t={contact.addressLabel} />
            </span>
            <div className="contact-tile-v">
              <p className="ledger-text">
                <T t={contact.address} />
              </p>
              <a className="arrow-link" href={contact.mapsUrl} target="_blank" rel="noopener noreferrer" data-cursor="map">
                <T t={contact.maps} />
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </article>

          <article className="contact-tile contact-tile-wide">
            <span className="svc-card-corners" aria-hidden="true" />
            <span className="mono contact-tile-k">
              <T t={contact.hoursLabel} />
            </span>
            <div className="contact-tile-v">
              <p className="ledger-text">
                <T t={contact.hours} />
              </p>
              {open !== null && (
                <span className={`status mono${open ? " is-open" : ""}`}>
                  <span className="status-dot" />
                  <T t={open ? contact.open : contact.closed} />
                </span>
              )}
            </div>
          </article>
        </div>

        <p className="disclaimer" data-reveal>
          <T t={contact.disclaimer} />
        </p>
      </div>
    </section>
  );
}
