import { Fragment } from "react";
import type { Bi } from "@/lib/content";

// Renders both languages; CSS shows the active one (html[data-lang]).
// `split` wraps each word for masked reveal animations. Splitting is by spaces only,
// never by character, so Tamil vowel signs stay attached to their letters.
export function T({ t, split }: { t: Bi; split?: boolean }) {
  return (
    <>
      <span className="l-ta" lang="ta">
        {split ? <Words text={t.ta} /> : t.ta}
      </span>
      <span className="l-en" lang="en">
        {split ? <Words text={t.en} /> : t.en}
      </span>
    </>
  );
}

export function Words({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="w">
            <span className="wi">{w}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}
