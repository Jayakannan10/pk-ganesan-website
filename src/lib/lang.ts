"use client";

import { useSyncExternalStore } from "react";

export type Lang = "ta" | "en";
const KEY = "pkg-lang";
const listeners = new Set<() => void>();

export function getLang(): Lang {
  return document.documentElement.dataset.lang === "en" ? "en" : "ta";
}

export function setLang(l: Lang) {
  const root = document.documentElement;
  root.dataset.lang = l;
  root.lang = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {}
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, () => "ta");
}

// Runs before first paint (inline in <body>) so the saved language never flashes.
export const langBootScript = `(function(){try{var l=localStorage.getItem("${KEY}");if(l==="en"||l==="ta"){document.documentElement.dataset.lang=l;document.documentElement.lang=l;}}catch(e){}if(location.hash){history.replaceState(null,"",location.pathname+location.search);}})();`;
