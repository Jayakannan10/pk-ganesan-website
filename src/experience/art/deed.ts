"use client";

import type { SceneFonts } from "../canvasText";
import { graphemes, makeCanvas, wrapLines } from "../canvasText";

/**
 * The specimen sale deed, drawn on 2D canvases in either language. Used as textures on the 3D
 * sheet (paper, handwriting mask, seal mask) and, composited, as the 2D fallback picture.
 */

export const PAPER_W = 2;
export const PAPER_H = 2.828;
export const TEX_W = 1024;
export const TEX_H = 1448;
export const SEAL_UV = { x: 0.735, y: 0.165 };
export const SEAL_R = 0.145; // radius in u units (fraction of paper width)

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type DeedLang = "ta" | "en";

/** Printed form colour (deep wine) and the specimen content, one full deed per language. */
const PRINT = "58,20,36";
const print = (a: number) => `rgba(${PRINT},${a})`;

type DeedCopy = {
  specimen: string;
  title: string;
  docNo: string;
  fields: { label: string; value: string }[];
  termsHead: string;
  body: string;
  sigs: { label: string; name: string }[];
  seal: string;
};

const COPY: Record<DeedLang, DeedCopy> = {
  ta: {
    specimen: "மாதிரி ஆவணம்",
    title: "கிரைய பத்திரம்",
    docNo: "ஆவண எண் 1284 / 2024",
    fields: [
      { label: "விற்பவர்", value: "திரு. ரா. முருகேசன்" },
      { label: "வாங்குபவர்", value: "திருமதி க. லட்சுமி" },
      { label: "சர்வே எண்", value: "245/3B, போடிநாயக்கனூர் கிராமம்" },
      { label: "சார்பதிவாளர் அலுவலகம்", value: "போடிநாயக்கனூர்" },
    ],
    termsHead: "கிரைய விவரம்",
    body:
      "2024ஆம் ஆண்டு மார்ச் மாதம் 15ஆம் தேதி தேனி மாவட்டம், போடிநாயக்கனூரில் எழுதிக் கொடுக்கப்பட்ட கிரைய பத்திரம். " +
      "கீழ்க்கண்ட சொத்தின் முழு உரிமையாளரான விற்பவர், கிரையத் தொகை ரூ. 12,50,000/- (பன்னிரண்டு லட்சத்து ஐம்பதாயிரம் மட்டும்) " +
      "முழுவதையும் பெற்றுக்கொண்டு, அச்சொத்தை இன்று முதல் வாங்குபவருக்கு முழு உரிமையுடன் கிரையம் செய்து கொடுக்கிறார். " +
      "இச்சொத்தின் மீது எவ்வித வில்லங்கமும் இல்லை என உறுதியளிக்கிறார்.",
    sigs: [
      { label: "விற்பவர் கையொப்பம்", name: "ரா. முருகேசன்" },
      { label: "வாங்குபவர் கையொப்பம்", name: "க. லட்சுமி" },
    ],
    seal: "பி.கே. கணேசன்  •  பத்திர எழுத்தர்  •  போடிநாயக்கனூர்  •  ",
  },
  en: {
    specimen: "SPECIMEN",
    title: "SALE DEED",
    docNo: "DOCUMENT No. 1284 / 2024",
    fields: [
      { label: "Seller", value: "Mr. R. Murugesan" },
      { label: "Buyer", value: "Mrs. K. Lakshmi" },
      { label: "Survey No.", value: "245/3B, Bodinayakanur village" },
      { label: "Sub-Registrar office", value: "Bodinayakanur" },
    ],
    termsHead: "TERMS OF SALE",
    body:
      "This deed of sale is executed on the 15th day of March 2024 at Bodinayakanur, Theni District. " +
      "The seller, being the absolute owner of the property described below, has received the full consideration " +
      "of Rs. 12,50,000/- (Rupees twelve lakh fifty thousand only) and hereby conveys the said property to the buyer " +
      "with all rights from this day, and declares that it is free from every encumbrance.",
    sigs: [
      { label: "Seller's signature", name: "R. Murugesan" },
      { label: "Buyer's signature", name: "K. Lakshmi" },
    ],
    seal: "P.K GANESAN  •  DOCUMENT WRITER  •  BODINAYAKANUR  •  ",
  },
};

const FIELD_Y0 = 370;
const FIELD_GAP = 90;
const TERMS_Y = 724;
const BODY_Y0 = 772;
const BODY_GAP = 44;
const BODY_LINES = 8;
const SIG_Y = [1196, 1320];
const MARGIN = 108;
const VALUE_X = 490;

export function drawPaper(f: SceneFonts, lang: DeedLang) {
  const T = COPY[lang];
  const ta = lang === "ta";
  const [c, g] = makeCanvas(TEX_W, TEX_H);
  const rnd = mulberry32(11);

  g.fillStyle = "#f5efe2";
  g.fillRect(0, 0, TEX_W, TEX_H);
  const grd = g.createRadialGradient(TEX_W * 0.42, TEX_H * 0.38, 80, TEX_W / 2, TEX_H / 2, TEX_H * 0.78);
  grd.addColorStop(0, "rgba(255,255,255,0.4)");
  grd.addColorStop(1, "rgba(150,110,60,0.22)");
  g.fillStyle = grd;
  g.fillRect(0, 0, TEX_W, TEX_H);

  // paper fibres
  for (let i = 0; i < 3200; i++) {
    g.strokeStyle = `rgba(110,85,55,${0.025 + rnd() * 0.05})`;
    g.lineWidth = 0.5 + rnd() * 0.8;
    const x = rnd() * TEX_W, y = rnd() * TEX_H, a = rnd() * Math.PI * 2, l = 4 + rnd() * 16;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rnd() * 3, y + Math.sin(a) * l * 0.5 + rnd() * 3, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }

  // border
  g.strokeStyle = print(0.8);
  g.lineWidth = 3;
  g.strokeRect(46, 46, TEX_W - 92, TEX_H - 92);
  g.lineWidth = 1;
  g.strokeRect(58, 58, TEX_W - 116, TEX_H - 116);
  const diamond = (x: number, y: number, s: number) => {
    g.beginPath();
    g.moveTo(x, y - s);
    g.lineTo(x + s, y);
    g.lineTo(x, y + s);
    g.lineTo(x - s, y);
    g.closePath();
    g.fill();
  };
  g.fillStyle = print(1);
  [[46, 46], [TEX_W - 46, 46], [46, TEX_H - 46], [TEX_W - 46, TEX_H - 46]].forEach(([x, y]) => diamond(x, y, 9));

  // specimen tag (top left) and office mark (top right)
  g.font = ta ? `600 17px ${f.sansTa}` : `600 15px ${f.mono}`;
  g.letterSpacing = ta ? "0px" : "4px";
  const tagW = g.measureText(T.specimen).width + 28;
  g.strokeStyle = "rgba(200,40,63,0.75)";
  g.lineWidth = 1.5;
  g.strokeRect(MARGIN - 4, 92, tagW, 34);
  g.fillStyle = "rgba(200,40,63,0.85)";
  g.textAlign = "left";
  g.fillText(T.specimen, MARGIN + 10, 115);
  g.textAlign = "right";
  g.font = `600 20px ${f.mono}`;
  g.fillStyle = print(0.7);
  g.letterSpacing = "4px";
  g.fillText("P.K G", TEX_W - 104, 116);
  g.font = `400 14px ${f.mono}`;
  g.fillText("DOCS", TEX_W - 104, 136);
  g.letterSpacing = "0px";

  // title
  g.textAlign = "center";
  g.fillStyle = print(1);
  if (ta) {
    g.font = `700 70px ${f.serifTa}`;
    g.fillText(T.title, TEX_W / 2, 210);
    g.font = `500 22px ${f.sansTa}`;
    g.fillStyle = print(0.7);
    g.fillText(T.docNo, TEX_W / 2, 254);
  } else {
    g.font = `600 70px ${f.serifEn}`;
    g.letterSpacing = "8px";
    g.fillText(T.title, TEX_W / 2 + 4, 210);
    g.font = `500 18px ${f.mono}`;
    g.letterSpacing = "5px";
    g.fillStyle = print(0.7);
    g.fillText(T.docNo, TEX_W / 2 + 3, 254);
    g.letterSpacing = "0px";
  }
  g.strokeStyle = print(0.55);
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(190, 288);
  g.lineTo(TEX_W / 2 - 18, 288);
  g.moveTo(TEX_W / 2 + 18, 288);
  g.lineTo(TEX_W - 190, 288);
  g.stroke();
  g.fillStyle = print(1);
  diamond(TEX_W / 2, 288, 6);

  // printed field labels with dotted lines for the written values
  g.textAlign = "left";
  T.fields.forEach(({ label }, i) => {
    const y = FIELD_Y0 + i * FIELD_GAP;
    g.fillStyle = print(1);
    g.font = ta ? `600 25px ${f.sansTa}` : `600 27px ${f.serifEn}`;
    g.fillText(label, MARGIN, y);
    g.fillStyle = print(0.7);
    g.fillText(":", 458, y);
    g.strokeStyle = print(0.45);
    g.setLineDash([2, 7]);
    g.beginPath();
    g.moveTo(476, y + 8);
    g.lineTo(TEX_W - MARGIN, y + 8);
    g.stroke();
    g.setLineDash([]);
  });

  // terms heading and ruled lines for the written body
  g.fillStyle = print(0.85);
  if (ta) g.font = `700 22px ${f.sansTa}`;
  else {
    g.font = `600 17px ${f.mono}`;
    g.letterSpacing = "5px";
  }
  g.fillText(T.termsHead, MARGIN, TERMS_Y);
  g.letterSpacing = "0px";
  g.strokeStyle = print(0.13);
  g.lineWidth = 1;
  for (let i = 0; i < BODY_LINES; i++) {
    const y = BODY_Y0 + i * BODY_GAP;
    g.beginPath();
    g.moveTo(MARGIN, y);
    g.lineTo(TEX_W - MARGIN, y);
    g.stroke();
  }

  // signature lines
  T.sigs.forEach(({ label }, i) => {
    const y = SIG_Y[i];
    g.strokeStyle = print(0.55);
    g.beginPath();
    g.moveTo(MARGIN, y);
    g.lineTo(450, y);
    g.stroke();
    g.fillStyle = print(0.8);
    g.font = ta ? `500 19px ${f.sansTa}` : `500 20px ${f.serifEn}`;
    g.fillText(label, MARGIN, y + 30);
  });
  return c;
}

/** Everything written by hand, as an alpha mask the shader reveals line by line. */
export function drawInk(f: SceneFonts, lang: DeedLang) {
  const T = COPY[lang];
  const ta = lang === "ta";
  const [c, g] = makeCanvas(TEX_W, TEX_H);
  g.fillStyle = "#fff";
  g.strokeStyle = "#fff";
  g.textAlign = "left";
  g.lineCap = "round";
  g.lineJoin = "round";

  // field values, slightly slanted like a pen
  g.font = ta ? `500 26px ${f.serifTa}` : `italic 400 31px ${f.serifEn}`;
  T.fields.forEach(({ value }, i) => {
    g.fillText(value, VALUE_X, FIELD_Y0 + i * FIELD_GAP - 2, TEX_W - MARGIN - VALUE_X);
  });

  // the terms, written on the ruled lines
  g.font = ta ? `400 22px ${f.serifTa}` : `italic 400 26px ${f.serifEn}`;
  const lines = wrapLines(g, T.body, TEX_W - MARGIN * 2 - 8, 56, BODY_LINES);
  lines.forEach((line, i) => g.fillText(line, MARGIN + (i === 0 ? 56 : 0) + 4, BODY_Y0 + i * BODY_GAP - 9));

  // signatures: the name, slanted, with a flourish underneath
  T.sigs.forEach(({ name }, i) => {
    const y = SIG_Y[i];
    g.save();
    g.translate(140 + i * 16, y - 14);
    g.transform(1, 0, -0.28, 1, 0, 0);
    g.font = ta ? `600 30px ${f.serifTa}` : `italic 500 38px ${f.serifEn}`;
    g.fillText(name, 0, 0);
    g.restore();
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(128 + i * 16, y - 4);
    g.bezierCurveTo(220, y + 12, 330, y - 26, 420 - i * 10, y - 8);
    g.stroke();
  });
  return c;
}

export function drawSeal(f: SceneFonts, lang: DeedLang) {
  const [c, g] = makeCanvas(512, 512);
  g.translate(256, 256);
  g.strokeStyle = "#fff";
  g.fillStyle = "#fff";
  const ring = (r: number, w: number) => {
    g.lineWidth = w;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  };
  ring(238, 11);
  ring(220, 3);
  ring(146, 3);
  ring(136, 1.5);

  g.font = lang === "ta" ? `700 24px ${f.sansTa}` : `700 25px ${f.mono}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const chars = graphemes(COPY[lang].seal);
  // space each character by its own width, so wide Tamil letters don't crowd
  const widths = chars.map((ch) => g.measureText(ch).width + (lang === "ta" ? 1.5 : 0));
  const total = widths.reduce((a, b) => a + b, 0);
  let acc = 0;
  chars.forEach((ch, i) => {
    g.save();
    g.rotate(((acc + widths[i] / 2) / total) * Math.PI * 2);
    g.fillText(ch, 0, -182);
    g.restore();
    acc += widths[i];
  });

  g.font = `800 92px ${f.serifEn}`;
  g.fillText("PKG", 0, 6);
  g.font = `500 17px ${f.mono}`;
  g.fillText("C.63.PYK/1991", 0, 72);
  g.font = `500 15px ${f.mono}`;
  g.fillText("C.01/2024", 0, -66);
  return c;
}

/** Blue-black pen and the muted-red office seal. */
export const INK_COLOR = "#1f2b5e";
export const SEAL_COLOR = "#a8383a";

/** The finished deed as one flat picture (2D fallback when there is no WebGL / motion). */
export function drawDeedComposite(f: SceneFonts, lang: DeedLang) {
  const paper = drawPaper(f, lang);
  const ink = drawInk(f, lang);
  const seal = drawSeal(f, lang);
  const [c, g] = makeCanvas(TEX_W, TEX_H);
  g.drawImage(paper, 0, 0);
  const tint = (mask: HTMLCanvasElement, color: string, w: number, h: number, x: number, y: number, rot = 0) => {
    const [t, tg] = makeCanvas(mask.width, mask.height);
    tg.drawImage(mask, 0, 0);
    tg.globalCompositeOperation = "source-in";
    tg.fillStyle = color;
    tg.fillRect(0, 0, t.width, t.height);
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.globalAlpha = 0.88;
    g.drawImage(t, -w / 2, -h / 2, w, h);
    g.restore();
  };
  tint(ink, INK_COLOR, TEX_W, TEX_H, TEX_W / 2, TEX_H / 2);
  const d = SEAL_R * 2 * TEX_W;
  tint(seal, SEAL_COLOR, d, d, SEAL_UV.x * TEX_W, (1 - SEAL_UV.y) * TEX_H, 0.18);
  return c;
}
