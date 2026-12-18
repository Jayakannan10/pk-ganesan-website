"use client";

import { useEffect, useState } from "react";
import { contact, tel, wa } from "@/lib/content";
import { T } from "./T";

// Mon–Sat 9:30–20:00, India time, whatever the visitor's own time zone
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
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const check = () => setOpen(isOpenNow());
    check();
    const t = setInterval(check, 60_000);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="contact section" data-section="contact" data-theme="saffron">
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

        <div className="ledger">
          {contact.people.map((p, i) => (
            <div className="ledger-row" key={i} data-reveal>
              <span className="ledger-key">
                <T t={p.name} />
              </span>
              <div className="ledger-val">
                {p.phones.map((ph) => (
                  <div className="ledger-phone" key={ph}>
                    <a href={tel(ph)} className="big-link" data-cursor="call">
                      {ph}
                    </a>
                    <CopyButton value={ph} />
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="ledger-row" data-reveal>
            <span className="ledger-key">WhatsApp</span>
            <div className="ledger-val">
              <div className="ledger-phone">
                <a href={wa(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="big-link" data-cursor="whatsapp">
                  {contact.whatsapp}
                </a>
                <CopyButton value={contact.whatsapp} />
              </div>
            </div>
          </div>

          <div className="ledger-row" data-reveal>
            <span className="ledger-key">
              <T t={contact.addressLabel} />
            </span>
            <div className="ledger-val">
              <p className="ledger-text">
                <T t={contact.address} />
              </p>
              <a className="arrow-link" href={contact.mapsUrl} target="_blank" rel="noopener noreferrer" data-cursor="map">
                <T t={contact.maps} />
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          <div className="ledger-row" data-reveal>
            <span className="ledger-key">
              <T t={contact.hoursLabel} />
            </span>
            <div className="ledger-val">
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
          </div>
        </div>

        <p className="disclaimer" data-reveal>
          <T t={contact.disclaimer} />
        </p>
      </div>
    </section>
  );
}
