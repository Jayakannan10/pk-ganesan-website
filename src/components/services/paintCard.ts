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
    if (el.closest(".svc-card-seal")) continue;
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

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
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
  const rule = cs.getPropertyValue("--rule").trim() || "rgba(255,255,255,0.18)";
  const accent = cs.getPropertyValue("--accent").trim() || "#a78bfa";
  const radius = 28;

  // clear — transparent glass plate
  ctx.clearRect(0, 0, w, h);

  // frosted glass fill (semi-transparent so the scene shows through in WebGL if alpha is used;
  // otherwise reads as a soft dark glass tile)
  roundRect(ctx, 0, 0, w, h, radius);
  const glass = ctx.createLinearGradient(0, 0, w, h);
  glass.addColorStop(0, "rgba(255,255,255,0.20)");
  glass.addColorStop(0.42, "rgba(255,255,255,0.07)");
  glass.addColorStop(1, "rgba(139, 92, 246,0.12)");
  ctx.fillStyle = glass;
  ctx.fill();

  // deeper glass body
  roundRect(ctx, 0, 0, w, h, radius);
  ctx.fillStyle = "rgba(16, 36, 26,0.42)";
  ctx.fill();

  // rim
  roundRect(ctx, 0.75, 0.75, w - 1.5, h - 1.5, radius - 0.5);
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // inner rounded frame
  roundRect(ctx, 12, 12, w - 24, h - 24, 20);
  ctx.strokeStyle = rule;
  ctx.lineWidth = 1;
  ctx.stroke();

  // specular sheen
  const sheen = ctx.createLinearGradient(0, 0, w * 0.7, h);
  sheen.addColorStop(0, "rgba(255,255,255,0.38)");
  sheen.addColorStop(0.32, "rgba(255,255,255,0)");
  sheen.addColorStop(0.7, "rgba(255,255,255,0)");
  sheen.addColorStop(1, "rgba(167, 139, 250,0.14)");
  roundRect(ctx, 0, 0, w, h, radius);
  ctx.fillStyle = sheen;
  ctx.fill();

  // PKG seal
  const seal = card.querySelector<HTMLElement>(".svc-card-seal");
  if (seal) {
    const sr = seal.getBoundingClientRect();
    const cx = sr.left - r.left + sr.width / 2;
    const cy = sr.top - r.top + sr.height / 2;
    const rad = Math.min(sr.width, sr.height) / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fill();
    ctx.strokeStyle = "rgba(167, 139, 250,0.55)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, rad - 3.5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = `600 9px ${root.getPropertyValue("--font-mono").trim() || "monospace"}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalAlpha = 0.9;
    ctx.fillText("PKG", cx, cy + 0.5);
    ctx.globalAlpha = 1;
    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";
  }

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
