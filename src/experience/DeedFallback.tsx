"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLang } from "@/lib/lang";
import { drawDeedComposite, TEX_H, TEX_W } from "./art/deed";
import { useSceneFonts } from "./canvasText";

/**
 * The 2D version of the hero deed (no WebGL, or reduced motion): the same artwork, drawn
 * once as a flat picture and laid in the hero with a CSS shadow. Redrawn on language change.
 */
export default function DeedFallback() {
  const fonts = useSceneFonts();
  const lang = useLang();
  const ref = useRef<HTMLCanvasElement>(null);
  // only ever rendered in the browser (StageLoader picks 2D after mount)
  const [host] = useState(() => document.querySelector<HTMLElement>(".hero"));

  useEffect(() => {
    const c = ref.current;
    if (!c || !fonts) return;
    c.getContext("2d")!.drawImage(drawDeedComposite(fonts, lang), 0, 0);
  }, [fonts, lang, host]);

  if (!host) return null;
  return createPortal(
    <div className="deed-2d" aria-hidden="true">
      <canvas ref={ref} width={TEX_W} height={TEX_H} />
    </div>,
    host,
  );
}
