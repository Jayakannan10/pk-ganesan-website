"use client";

import { useEffect, useState } from "react";

/**
 * Tamil (and English) on 3D objects.
 *
 * Tamil needs the browser's own text shaper (conjuncts, vowel signs that sit before the
 * consonant), which troika/drei <Text> and Text3D don't do. So every piece of text that
 * appears ON a 3D object is drawn on a 2D canvas with the fonts next/font already loaded,
 * then used as a CanvasTexture. Real, readable content stays in the DOM.
 */

export type SceneFonts = { serifTa: string; serifEn: string; sansTa: string; mono: string };

function cssFont(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

let fontsPromise: Promise<SceneFonts> | null = null;

/** Resolve the next/font families and wait until every face the textures use is loaded. */
export function loadSceneFonts(): Promise<SceneFonts> {
  if (fontsPromise) return fontsPromise;
  const f: SceneFonts = {
    serifTa: cssFont("--font-serif-ta", "serif"),
    serifEn: cssFont("--font-serif-en", "serif"),
    sansTa: cssFont("--font-sans-ta", "sans-serif"),
    mono: cssFont("--font-mono", "monospace"),
  };
  const ta = "கிரைய பத்திரம் முருகேசன் கையொப்பம்";
  fontsPromise = Promise.all([
    document.fonts.load(`700 70px ${f.serifTa}`, ta),
    document.fonts.load(`400 22px ${f.serifTa}`, ta),
    document.fonts.load(`600 25px ${f.sansTa}`, ta),
    document.fonts.load(`500 22px ${f.mono}`, "SALE DEED 1284"),
    document.fonts.load(`600 70px ${f.serifEn}`, "SALE DEED Seller"),
    document.fonts.load(`italic 400 26px ${f.serifEn}`, "This deed of sale"),
    document.fonts.load(`800 92px ${f.serifEn}`, "PKG"),
  ])
    .catch(() => {})
    .then(() => document.fonts.ready)
    .then(() => f);
  return fontsPromise;
}

export function useSceneFonts() {
  const [fonts, setFonts] = useState<SceneFonts | null>(null);
  useEffect(() => {
    let on = true;
    loadSceneFonts().then((f) => on && setFonts(f));
    return () => {
      on = false;
    };
  }, []);
  return fonts;
}

export function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")! as CanvasRenderingContext2D & { letterSpacing?: string }] as const;
}

/** Split into user-perceived characters, so Tamil vowel signs stay with their consonant. */
export function graphemes(text: string) {
  type Seg = new (l: string, o: { granularity: string }) => { segment: (t: string) => Iterable<{ segment: string }> };
  const S = (Intl as unknown as { Segmenter?: Seg }).Segmenter;
  return S ? [...new S("ta", { granularity: "grapheme" }).segment(text)].map((s) => s.segment) : [...text];
}

/** Break text into lines that fit, the first one indented like a paragraph. */
export function wrapLines(g: CanvasRenderingContext2D, text: string, width: number, indent = 0, maxLines = 99) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    const room = width - (lines.length === 0 ? indent : 0);
    if (g.measureText(test).width > room && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) return lines;
    } else line = test;
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}
