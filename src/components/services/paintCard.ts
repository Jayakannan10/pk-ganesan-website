/**
 * Paints a DOM service card onto a canvas, word by word at the browser's own layout positions,
 * so the WebGL copy lines up with the real card when it lands in the grid.
 * Only the visible language is painted: text in display:none spans has no client rects.
 */

const fontOf = (st: CSSStyleDeclaration) => `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;

function visibleTexts(card: HTMLElement) {
  const out: { node: Text; el: HTMLElement; st: CSSStyleDeclaration }[] = [];
  const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const node = n as Text;
    const el = node.parentElement;
    if (!el || !node.data.trim() || !el.getClientRects().length) continue;
    out.push({ node, el, st: getComputedStyle(el) });
  }
  return out;
}

/** Make sure every font the visible text uses is loaded before painting. */
export async function loadCardFonts(cards: HTMLElement[]) {
  const jobs = new Map<string, string>();
  cards.forEach((card) =>
    visibleTexts(card).forEach(({ node, st }) => {
      const f = fontOf(st);
      jobs.set(f, (jobs.get(f) ?? "") + node.data);
    }),
  );
  await Promise.all([...jobs].map(([f, text]) => document.fonts.load(f, text.slice(0, 400)).catch(() => [])));
}

export function paintCard(card: HTMLElement, scale: number): HTMLCanvasElement {
  const r = card.getBoundingClientRect();
  const w = r.width;
  const h = r.height;
  const cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.round(w * scale));
  cv.height = Math.max(1, Math.round(h * scale));
  const ctx = cv.getContext("2d")!;
  ctx.scale(cv.width / w, cv.height / h);

  const cs = getComputedStyle(card);
  const root = getComputedStyle(document.documentElement);
  const rule = cs.getPropertyValue("--rule").trim() || "rgba(43,19,32,0.13)";
  const top = parseFloat(cs.borderTopWidth) || 0;

  // paper, with the faint ruling of the CSS background
  ctx.fillStyle = cs.backgroundColor;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(43,19,32,0.06)";
  for (let y = top + 33; y < h; y += 34) ctx.fillRect(0, y, w, 1);

  // the mixed-colour top edge
  const mix = ctx.createLinearGradient(0, 0, w, 0);
  mix.addColorStop(0, root.getPropertyValue("--jade").trim() || "#12b39a");
  mix.addColorStop(0.52, root.getPropertyValue("--saffron").trim() || "#ffa62b");
  mix.addColorStop(1, root.getPropertyValue("--ruby").trim() || "#e8364f");
  ctx.fillStyle = mix;
  ctx.fillRect(0, 0, w, top);

  // inner frame (the card's ::before)
  ctx.strokeStyle = rule;
  ctx.lineWidth = 1;
  ctx.strokeRect(10.5, top + 10.5, w - 21, h - top - 21);

  // hairline above the call to action, when it is shown
  const cta = card.querySelector<HTMLElement>(".svc-card-cta");
  if (cta && cta.getClientRects().length) {
    const cr = cta.getBoundingClientRect();
    ctx.fillStyle = rule;
    ctx.fillRect(cr.left - r.left, cr.top - r.top, cr.width, 1);
  }

  const range = document.createRange();
  const hasSpacing = "letterSpacing" in ctx;
  for (const { node, el, st } of visibleTexts(card)) {
    let alpha = 1;
    for (let a: HTMLElement | null = el; a && a !== card; a = a.parentElement) alpha *= parseFloat(getComputedStyle(a).opacity) || 0;
    if (alpha <= 0) continue;

    ctx.font = fontOf(st);
    if (hasSpacing) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = st.letterSpacing === "normal" ? "0px" : st.letterSpacing;
    const strokeW = parseFloat(st.getPropertyValue("-webkit-text-stroke-width")) || 0;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = st.color;
    ctx.strokeStyle = st.getPropertyValue("-webkit-text-stroke-color") || st.color;
    ctx.lineWidth = strokeW;
    const fill = !/rgba\([^)]*,\s*0\)$/.test(st.color) && st.color !== "transparent";

    for (const m of node.data.matchAll(/\S+/g)) {
      range.setStart(node, m.index!);
      range.setEnd(node, m.index! + m[0].length);
      const rect = range.getClientRects()[0];
      if (!rect || !rect.width) continue;
      const word = st.textTransform === "uppercase" ? m[0].toUpperCase() : m[0];
      const ascent = ctx.measureText(word).fontBoundingBoxAscent ?? rect.height * 0.8;
      const x = rect.left - r.left;
      const y = rect.top - r.top + ascent;
      if (fill) ctx.fillText(word, x, y);
      if (strokeW > 0) ctx.strokeText(word, x, y);
    }
  }
  ctx.globalAlpha = 1;
  return cv;
}
