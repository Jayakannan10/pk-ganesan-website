"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { about, tel } from "@/lib/content";
import { onReady } from "@/lib/ready";
import { reducedMotion } from "@/lib/scroll";
import { T } from "./T";

gsap.registerPlugin(ScrollTrigger);

/**
 * Team portraits, in their natural colours.
 *  - scroll: curtain-wipe reveal with the photo settling from a zoom, name plate slides up after
 *  - scroll: gentle parallax of the photo inside its frame
 *  - hover (mouse): 3D tilt toward the pointer with a moving sheen
 */
export default function Team() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {});
    const cleanups: (() => void)[] = [];

    const off = onReady(() => {
      ctx.add(() => {
        el.querySelectorAll<HTMLElement>(".person").forEach((card, i) => {
          const frame = card.querySelector<HTMLElement>(".person-frame")!;
          const img = card.querySelector<HTMLElement>(".person-media img")!;
          const plate = card.querySelector<HTMLElement>(".person-plate")!;
          const info = card.querySelector<HTMLElement>(".person-info")!;

          gsap
            .timeline({ scrollTrigger: { trigger: card, start: "top 82%" }, delay: i * 0.18 })
            .fromTo(frame, { clipPath: "inset(100% 0% 0% 0% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 28px)", duration: 1.5, ease: "expo.inOut" })
            .fromTo(img, { scale: 1.35 }, { scale: 1, duration: 1.9, ease: "expo.out" }, 0.15)
            .fromTo(plate, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, ease: "expo.out" }, 0.9)
            .fromTo(info, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: "power3.out" }, 1.05);

          // parallax: the photo drifts inside its frame
          gsap.fromTo(
            img,
            { yPercent: -6 },
            { yPercent: 6, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true } },
          );
        });
      });
    });

    // tilt + sheen, mouse only
    if (window.matchMedia("(pointer: fine)").matches) {
      el.querySelectorAll<HTMLElement>(".person-tilt").forEach((tilt) => {
        const rx = gsap.quickTo(tilt, "rotationX", { duration: 0.7, ease: "power3.out" });
        const ry = gsap.quickTo(tilt, "rotationY", { duration: 0.7, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          const r = tilt.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          ry((x - 0.5) * 14);
          rx((0.5 - y) * 12);
          tilt.style.setProperty("--mx", `${x * 100}%`);
          tilt.style.setProperty("--my", `${y * 100}%`);
        };
        const leave = () => {
          rx(0);
          ry(0);
        };
        tilt.addEventListener("pointermove", move);
        tilt.addEventListener("pointerleave", leave);
        cleanups.push(() => {
          tilt.removeEventListener("pointermove", move);
          tilt.removeEventListener("pointerleave", leave);
        });
      });
    }

    return () => {
      off();
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, []);

  return (
    <div className="people" ref={root}>
      {about.people.map((p, i) => (
        <article className="person" key={i}>
          <div className="person-tilt">
            <div className="person-ring" aria-hidden="true" />
            <div className="person-frame">
              <div className="person-media">
                <Image src={p.photo} alt={p.name.en} width={258} height={348} sizes="340px" />
              </div>
              <span className="person-sheen" aria-hidden="true" />
              <span className="person-index mono">0{i + 1}</span>
              <div className="person-plate">
                <h3 className="person-name">
                  <T t={p.name} />
                </h3>
                <p className="person-role">
                  <T t={p.role} />
                </p>
              </div>
            </div>
          </div>
          <div className="person-info">
            {p.parent && (
              <p className="person-parent">
                <T t={p.parent} />
              </p>
            )}
            <div className="person-phones">
              {p.phones.map((ph) => (
                <a key={ph} href={tel(ph)} className="phone-pill" data-cursor="call">
                  <span className="phone-dot" aria-hidden="true" />
                  <span className="mono">{ph}</span>
                  <span className="phone-arrow" aria-hidden="true">
                    ↗
                  </span>
                </a>
              ))}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
