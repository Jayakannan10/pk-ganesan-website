import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * The hero's 3D scene, built in code rather than imported, so there are no model files to download:
 *  - a sheet of deed paper (canvas-drawn texture, custom shader for bend, light, writing and seal ink)
 *  - a turned wooden rubber stamp (lathe geometry) that presses the office seal onto the sheet
 *  - drifting dust lit by the desk lamp
 * Everything is driven by two numbers: `intro` (time, after load) and `progress` (scroll through the hero).
 */

export type SceneFonts = { serifTa: string; serifEn: string; sansTa: string; mono: string };

const PAPER_W = 2;
const PAPER_H = 2.828;
const TEX_W = 1024;
const TEX_H = 1448;
const SEAL_UV = new THREE.Vector2(0.735, 0.165);
const SEAL_R = 0.145; // radius in u units (fraction of paper width)

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t: number) => t * t * t;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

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

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string };

// ---------- textures ----------

export type DeedLang = "ta" | "en";

/** Printed form colour (deep wine) and the specimen content, one full deed per language. */
const PRINT = "31,61,43"; // forest-green print, the site's base colour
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

/** Break text into lines that fit, the first one indented like a paragraph. */
function wrap(g: CanvasRenderingContext2D, text: string, width: number, indent: number, maxLines: number) {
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

function drawPaper(f: SceneFonts, lang: DeedLang) {
  const T = COPY[lang];
  const ta = lang === "ta";
  const [c, g0] = canvas(TEX_W, TEX_H);
  const g = g0 as Ctx;
  const rnd = mulberry32(11);

  g.fillStyle = "#f1e9d6";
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
  g.strokeStyle = "rgba(124, 77, 223,0.75)";
  g.lineWidth = 1.5;
  g.strokeRect(MARGIN - 4, 92, tagW, 34);
  g.fillStyle = "rgba(124, 77, 223,0.85)";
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
function drawInk(f: SceneFonts, lang: DeedLang) {
  const T = COPY[lang];
  const ta = lang === "ta";
  const [c, g] = canvas(TEX_W, TEX_H);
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
  const lines = wrap(g, T.body, TEX_W - MARGIN * 2 - 8, 56, BODY_LINES);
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

/** Split into user-perceived characters, so Tamil vowel signs stay with their consonant. */
function graphemes(text: string) {
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: string }) => { segment: (t: string) => Iterable<{ segment: string }> } }).Segmenter;
  return Seg ? [...new Seg("ta", { granularity: "grapheme" }).segment(text)].map((s) => s.segment) : [...text];
}

function drawSeal(f: SceneFonts, lang: DeedLang) {
  const [c, g0] = canvas(512, 512);
  const g = g0 as Ctx;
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

// ---------- shaders ----------

const paperVert = /* glsl */ `
uniform float uTime;
uniform float uWave;
uniform float uCurl;
uniform float uPress;
uniform vec2 uSealUv;
uniform float uAspect;
varying vec2 vUv;
varying vec3 vWorld;

void main() {
  vUv = uv;
  vec3 p = position;
  float w = sin(uv.x * 3.1 + uTime * 0.8) * 0.035 + sin(uv.y * 2.3 + uTime * 0.55) * 0.03;
  p.z += w * uWave;
  float corner = max(0.0, (uv.x + (1.0 - uv.y)) - 1.35);
  p.z += corner * corner * 1.4 * uCurl;
  float top = max(0.0, uv.y - 0.82);
  p.z += top * top * 1.6 * uCurl;
  float d = length((uv - uSealUv) * vec2(1.0, uAspect));
  p.z -= uPress * 0.035 * smoothstep(0.32, 0.0, d);
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const paperFrag = /* glsl */ `
uniform sampler2D uPaper;
uniform sampler2D uInk;
uniform sampler2D uSeal;
uniform float uWrite;
uniform float uSealAmt;
uniform float uStampH;
uniform float uStampVis;
uniform float uOpacity;
uniform float uAspect;
uniform vec2 uSealUv;
uniform float uSealR;
uniform float uSealRot;
uniform vec3 uLightDir;
uniform vec3 uInkColor;
uniform vec3 uSealColor;
varying vec2 vUv;
varying vec3 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

void main() {
  vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 paper = texture2D(uPaper, vUv).rgb;
  vec3 col = paper;

  if (gl_FrontFacing) {
    // ink is written line by line, in reading order
    float bands = ${(TEX_H / 44).toFixed(1)};
    float row = floor((1.0 - vUv.y) * bands);
    float order = (row + vUv.x) / bands;
    float writeHead = mix(0.2, 0.97, uWrite);
    float reveal = 1.0 - smoothstep(writeHead - 0.004, writeHead, order);
    float ink = texture2D(uInk, vUv).a * reveal;
    col = mix(col, uInkColor, ink * 0.9);

    // seal impression, with uneven ink pickup
    vec2 d = (vUv - uSealUv) * vec2(1.0, uAspect) / uSealR;
    float c = cos(uSealRot), s = sin(uSealRot);
    d = mat2(c, -s, s, c) * d;
    vec2 suv = d * 0.5 + 0.5;
    if (suv.x > 0.0 && suv.x < 1.0 && suv.y > 0.0 && suv.y < 1.0) {
      float seal = texture2D(uSeal, suv).a;
      float grit = noise(vUv * 90.0) * 0.6 + noise(vUv * 340.0) * 0.4;
      float press = smoothstep(0.18, 0.55, grit + 0.42 - length(d) * 0.18);
      seal *= press * uSealAmt;
      col = mix(col, uSealColor, seal * 0.88);
    }

    // soft contact shadow under the stamp
    float sd = length((vUv - uSealUv) * vec2(1.0, uAspect));
    float rad = mix(0.15, 0.55, uStampH);
    float shadow = (1.0 - smoothstep(0.0, rad, sd)) * (1.0 - uStampH * 0.85) * 0.5 * uStampVis;
    col *= 1.0 - shadow;
  } else {
    N = -N;
    col = paper * 0.86;
  }

  vec3 L = normalize(uLightDir);
  float diff = max(dot(N, L), 0.0) * 0.72 + 0.38;
  vec3 V = normalize(cameraPosition - vWorld);
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), 36.0) * 0.07;
  col = col * diff + spec;

  gl_FragColor = vec4(col, uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const dustVert = /* glsl */ `
uniform float uTime;
uniform float uPixel;
attribute float aSeed;
varying float vAlpha;
void main() {
  vec3 p = position;
  p.y = mod(p.y + uTime * (0.05 + aSeed * 0.08) + 4.0, 8.0) - 4.0;
  p.x += sin(uTime * 0.3 + aSeed * 20.0) * 0.15;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (1.5 + aSeed * 3.5) * uPixel * (6.0 / -mv.z);
  vAlpha = 0.25 + 0.5 * aSeed;
}
`;
const dustFrag = /* glsl */ `
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vAlpha;
  gl_FragColor = vec4(1.0, 0.86, 0.66, a * 0.55);
}
`;

// ---------- stamp model ----------

function buildStamp() {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: "#23382a", roughness: 0.32, metalness: 0.05 });
  const brass = new THREE.MeshStandardMaterial({ color: "#c9b994", roughness: 0.28, metalness: 0.95 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#3b1f80", roughness: 0.85, metalness: 0 });

  const handleProfile = [
    [0.0, 0.3], [0.085, 0.3], [0.07, 0.36], [0.062, 0.5], [0.075, 0.6], [0.13, 0.7],
    [0.175, 0.8], [0.18, 0.88], [0.16, 0.96], [0.11, 1.02], [0.05, 1.05], [0.0, 1.055],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const handle = new THREE.Mesh(new THREE.LatheGeometry(handleProfile, 48), wood);

  const baseProfile = [
    [0.0, 0.05], [0.3, 0.05], [0.305, 0.07], [0.305, 0.17], [0.29, 0.2], [0.2, 0.235], [0.12, 0.27], [0.09, 0.3], [0.0, 0.3],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const base = new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 64), wood);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.312, 0.312, 0.035, 64), brass);
  ring.position.y = 0.12;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.03, 32), brass);
  collar.position.y = 0.31;
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(SEAL_R * PAPER_W, SEAL_R * PAPER_W, 0.05, 64), rubber);
  pad.position.y = 0.025;

  group.add(handle, base, ring, collar, pad);
  // stamp axis: +Y (lathe) -> +Z, so the pad sits on the paper's local surface
  group.rotation.x = Math.PI / 2;
  const holder = new THREE.Group();
  holder.add(group);
  return { holder, materials: [wood, brass, rubber] };
}

// ---------- scene ----------

export class DeedScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  private rig = new THREE.Group();
  private sheet = new THREE.Group();
  private paperMat: THREE.ShaderMaterial;
  private dustMat: THREE.ShaderMaterial;
  private stamp: THREE.Group;
  private disposables: { dispose: () => void }[] = [];
  private raf = 0;
  private running = false;
  private timer = new THREE.Timer();
  private portrait = false;
  private halfW = 4;
  /** Free vertical band (fractions of the canvas height, top-down) below the hero copy. */
  private band = { top: 0.45, bottom: 1 };

  /** Written by the hero's scroll timeline; read every frame. */
  source: { progress: number; intro: number } = { progress: 0, intro: 0 };
  private p = 0;
  private pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  private fonts: SceneFonts;
  private lang: DeedLang;
  private paperTex!: THREE.CanvasTexture;
  private inkTex!: THREE.CanvasTexture;
  private sealTex!: THREE.CanvasTexture;

  constructor(canvasEl: HTMLCanvasElement, fonts: SceneFonts, lang: DeedLang) {
    this.fonts = fonts;
    this.lang = lang;
    this.renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.setClearColor(0x000000, 0);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = env;
    this.scene.environmentIntensity = 0.55;
    this.disposables.push(env);

    const key = new THREE.DirectionalLight("#f1e6cc", 2.5);
    key.position.set(-3, 5, 6);
    const rim = new THREE.DirectionalLight("#8fcfa5", 1.55);
    rim.position.set(4, -1, -3);
    this.scene.add(key, rim);

    this.camera.position.set(0, 0, 8);

    // paper
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const tex = (c: HTMLCanvasElement, srgb: boolean) => {
      const t = new THREE.CanvasTexture(c);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, maxAniso);
      this.disposables.push(t);
      return t;
    };
    this.paperMat = new THREE.ShaderMaterial({
      vertexShader: paperVert,
      fragmentShader: paperFrag,
      side: THREE.DoubleSide,
      transparent: true,
      uniforms: {
        uPaper: { value: (this.paperTex = tex(drawPaper(fonts, lang), true)) },
        uInk: { value: (this.inkTex = tex(drawInk(fonts, lang), false)) },
        uSeal: { value: (this.sealTex = tex(drawSeal(fonts, lang), false)) },
        uTime: { value: 0 },
        uWave: { value: 1 },
        uCurl: { value: 1 },
        uPress: { value: 0 },
        uWrite: { value: 0 },
        uSealAmt: { value: 0 },
        uStampH: { value: 1 },
        uStampVis: { value: 0 },
        uOpacity: { value: 0 },
        uAspect: { value: PAPER_H / PAPER_W },
        uSealUv: { value: SEAL_UV },
        uSealR: { value: SEAL_R },
        uSealRot: { value: -0.18 },
        uLightDir: { value: new THREE.Vector3(-0.45, 0.65, 0.9) },
        uInkColor: { value: new THREE.Color("#1f2b5e") }, // blue-black pen
        uSealColor: { value: new THREE.Color("#7c4ddf") }, // violet office-stamp ink (Electric Purple)
      },
    });
    const paperGeo = new THREE.PlaneGeometry(PAPER_W, PAPER_H, 48, 68);
    const paper = new THREE.Mesh(paperGeo, this.paperMat);
    this.disposables.push(paperGeo, this.paperMat);
    this.sheet.add(paper);

    // stamp, parented to the sheet so it always lands on the seal spot
    const { holder, materials } = buildStamp();
    this.stamp = holder;
    this.stamp.position.set((SEAL_UV.x - 0.5) * PAPER_W, (SEAL_UV.y - 0.5) * PAPER_H, 4);
    this.stamp.visible = false;
    this.sheet.add(this.stamp);
    materials.forEach((m) => this.disposables.push(m));
    holder.traverse((o) => {
      if (o instanceof THREE.Mesh) this.disposables.push(o.geometry);
    });

    this.rig.add(this.sheet);
    this.scene.add(this.rig);

    // dust
    const n = 260;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    const rnd = mulberry32(3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (rnd() - 0.5) * 12;
      pos[i * 3 + 1] = (rnd() - 0.5) * 8;
      pos[i * 3 + 2] = (rnd() - 0.5) * 6 - 0.5;
      seed[i] = rnd();
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    this.dustMat = new THREE.ShaderMaterial({
      vertexShader: dustVert,
      fragmentShader: dustFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPixel: { value: this.renderer.getPixelRatio() } },
    });
    this.scene.add(new THREE.Points(dustGeo, this.dustMat));
    this.disposables.push(dustGeo, this.dustMat);
  }

  /** Redraw the deed in the other language (the sheet keeps its place in the animation). */
  setLang(lang: DeedLang) {
    if (lang === this.lang) return;
    this.lang = lang;
    const swap = (t: THREE.CanvasTexture, c: HTMLCanvasElement) => {
      t.image = c;
      t.needsUpdate = true;
    };
    swap(this.paperTex, drawPaper(this.fonts, lang));
    swap(this.inkTex, drawInk(this.fonts, lang));
    swap(this.sealTex, drawSeal(this.fonts, lang));
    if (!this.running) this.renderFrame(0);
  }

  setPointer(x: number, y: number) {
    this.pointer.x = x;
    this.pointer.y = y;
  }

  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.portrait = w / h < 1.05;
    this.halfW = Math.tan(THREE.MathUtils.degToRad(17.5)) * 8 * (w / h);
    if (!this.running) this.renderFrame(0);
  }

  /** Portrait only: where the copy ends and the ticker begins, as fractions of the canvas height. */
  setBand(top: number, bottom: number) {
    this.band = { top: Math.min(Math.max(top, 0), 1), bottom: Math.min(Math.max(bottom, top), 1) };
    if (!this.running) this.renderFrame(0);
  }

  /** Portrait framing for the resting deed: fit it in the free band, or let it peek up from it. */
  private portraitRest() {
    const halfH = Math.tan(THREE.MathUtils.degToRad(17.5)) * 8;
    const toY = (f: number) => halfH * (1 - 2 * f); // canvas fraction → world y at z = 0
    const PROJ = PAPER_H * 0.95; // on-screen height of the tilted sheet at scale 1
    const widthFit = Math.min(1, this.halfW / 1.45);
    const pad = 0.03;
    const top = this.band.top + pad;
    const bottom = this.band.bottom - pad;
    const room = toY(top) - toY(bottom);
    const fit = Math.min(widthFit, (room * 0.92) / PROJ);
    if (fit >= 0.62 * widthFit) {
      // enough room: the whole deed rests between the copy and the ticker
      return { scale: fit, y: (toY(top) + toY(bottom)) / 2 };
    }
    // a phone: not enough room, so the top of the deed peeks up from below the copy
    const scale = widthFit * 0.86;
    return { scale, y: toY(top) - (PROJ * scale) / 2 };
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.timer.update(); // so the first delta after a pause doesn't include the paused time
    const loop = (now: number) => {
      if (!this.running) return;
      this.timer.update(now);
      this.renderFrame(Math.min(this.timer.getDelta(), 0.05));
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** Render one still frame (reduced motion / paused). */
  still() {
    this.renderFrame(0);
  }

  private renderFrame(dt: number) {
    const u = this.paperMat.uniforms;
    const time = this.timer.getElapsed();
    u.uTime.value = time;
    this.dustMat.uniforms.uTime.value = time;

    // a touch of inertia on top of the smooth scroll
    this.p += (this.source.progress - this.p) * (dt === 0 ? 1 : Math.min(1, dt * 7));
    const p = this.p;
    const intro = easeOut(this.source.intro);

    this.pointer.sx += (this.pointer.x - this.pointer.sx) * Math.min(1, dt * 3 || 1);
    this.pointer.sy += (this.pointer.y - this.pointer.sy) * Math.min(1, dt * 3 || 1);

    // ---- sheet choreography ----
    const portrait = this.portrait;
    // Narrow landscape panels share the hero with left copy — keep the deed further right.
    const narrowLandscape = !portrait && this.renderer.domElement.clientWidth < 900;
    const rest = portrait ? this.portraitRest() : null;
    const scale = rest ? rest.scale : narrowLandscape ? 0.84 : 1;
    const pose0 = rest
      ? { x: 0.12, y: rest.y, z: 0, rx: -0.36, ry: -0.22, rz: -0.08 }
      : {
          x: this.halfW * (narrowLandscape ? 0.55 : 0.4),
          y: narrowLandscape ? -0.45 : -0.05,
          z: 0,
          rx: -0.16,
          ry: -0.5,
          rz: -0.08,
        };
    const pose1 = { x: portrait ? 0 : this.halfW * 0.17, y: portrait ? -0.1 : 0.05, z: portrait ? -0.4 : 1.25, rx: -0.9, ry: 0, rz: 0.05 };
    const pose2 = portrait
      ? { x: 0, y: 1.25, z: -1.2, rx: -0.42, ry: 0.2, rz: 0.04 }
      : { x: -this.halfW * 0.36, y: 0, z: -0.4, rx: -0.28, ry: 0.55, rz: 0.08 };

    const t1 = easeInOut(range(p, 0.04, 0.3));
    const t2 = easeInOut(range(p, 0.62, 0.95));
    const pick = (k: keyof typeof pose0) => lerp(lerp(pose0[k], pose1[k], t1), pose2[k], t2);

    const introLift = (1 - intro) * -1.4;
    this.sheet.position.set(pick("x"), pick("y") + introLift, pick("z"));
    this.sheet.rotation.set(pick("rx") + (1 - intro) * 0.6, pick("ry") + (1 - intro) * -0.4, pick("rz"));
    this.sheet.scale.setScalar(scale);

    const idle = 1 - t1 * (1 - t2);
    this.sheet.position.y += Math.sin(time * 0.7) * 0.05 * idle;
    this.rig.rotation.x = this.pointer.sy * 0.1;
    this.rig.rotation.y = this.pointer.sx * 0.16;

    u.uOpacity.value = clamp(this.source.intro * 2.2);
    u.uWave.value = lerp(1, 0.15, t1 * (1 - t2));
    u.uCurl.value = lerp(1, 0.2, t1 * (1 - t2));
    u.uWrite.value = Math.max(easeInOut(range(this.source.intro, 0.25, 1)), range(p, 0, 0.14));

    // ---- stamp: descend, press, lift ----
    let z = 4.4;
    let visible = false;
    if (p > 0.17 && p < 0.86) {
      visible = true;
      if (p < 0.44) z = lerp(4.4, 0, easeIn(range(p, 0.17, 0.44)) * 0.35 + easeInOut(range(p, 0.17, 0.44)) * 0.65);
      else if (p < 0.54) z = 0;
      else z = lerp(0, 4.6, easeIn(range(p, 0.54, 0.84)));
    }
    const contact = p >= 0.44 && p <= 0.54 ? Math.sin(range(p, 0.44, 0.54) * Math.PI) : 0;
    this.stamp.visible = visible;
    this.stamp.position.z = z;
    this.stamp.rotation.set(-Math.min(z, 3) * 0.06, Math.min(z, 3) * 0.05, -0.18 + z * 0.08);
    this.stamp.scale.set(1, 1, 1 - contact * 0.07);

    u.uStampVis.value = visible ? 1 : 0;
    u.uStampH.value = clamp(z / 2.6);
    u.uPress.value = contact;
    u.uSealAmt.value = easeOut(range(p, 0.435, 0.5));

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.stop();
    this.timer.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
  }
}
