"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { onReady } from "@/lib/ready";
import { canRun3D, detectTier } from "./quality";
import { useStage, type Tier } from "./store";
import DeedFallback from "./DeedFallback";

// the whole 3D stack (three, fiber, postprocessing) is its own chunk, fetched after first paint
const Experience = dynamic(() => import("./Experience"), { ssr: false });

/**
 * Decides between the 3D experience and the 2D page. The HTML content is complete and usable
 * either way; WebGL is only loaded once the page has painted and the loader has lifted.
 */
export default function StageLoader() {
  const [mode, setMode] = useState<"pending" | "3d" | "2d">("pending");
  const setTier = useStage((s) => s.setTier);

  useEffect(() => {
    let cancelled = false;
    const off = onReady(() => {
      if (!canRun3D()) {
        document.documentElement.classList.add("no-3d");
        setMode("2d");
        return;
      }
      // development only: ?tier=high|medium|low to check each quality tier
      const forced = process.env.NODE_ENV !== "production" ? new URLSearchParams(location.search).get("tier") : null;
      const pick: Promise<Tier> =
        forced === "high" || forced === "medium" || forced === "low" ? Promise.resolve(forced) : detectTier();
      const go = () =>
        pick.then((tier) => {
          if (cancelled) return;
          setTier(tier);
          setMode("3d");
        });
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (idle) idle(go, { timeout: 1200 });
      else setTimeout(go, 200);
    });
    return () => {
      cancelled = true;
      off();
    };
  }, [setTier]);

  if (mode === "3d") return <Experience />;
  if (mode === "2d") return <DeedFallback />;
  return null;
}
