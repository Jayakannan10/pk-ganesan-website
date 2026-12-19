"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useLang } from "@/lib/lang";
import { heroBus } from "@/components/hero/bus";
import { drawInk, drawPaper, drawSeal, PAPER_H, PAPER_W, SEAL_R, SEAL_UV } from "../art/deed";
import { makeCanvas, useSceneFonts, type SceneFonts } from "../canvasText";
import { LangTextures } from "../langTextures";
import { createPaperMaterial } from "../materials/paper";
import { FOV, HERO_FRAME, LAMP } from "../path";
import { live } from "../store";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t: number) => t * t * t;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

const HALF_H = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * HERO_FRAME.distance;

/** A turned wooden rubber stamp with a brass ring (lathe geometry). */
function buildStamp() {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: "#3a2416", roughness: 0.32, metalness: 0.05 });
  const brass = new THREE.MeshStandardMaterial({ color: "#c09a55", roughness: 0.28, metalness: 0.95 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#5a1a1c", roughness: 0.85, metalness: 0 });
  const v = (pts: number[][]) => pts.map(([x, y]) => new THREE.Vector2(x, y));
  const handle = new THREE.Mesh(
    new THREE.LatheGeometry(v([[0, 0.3], [0.085, 0.3], [0.07, 0.36], [0.062, 0.5], [0.075, 0.6], [0.13, 0.7], [0.175, 0.8], [0.18, 0.88], [0.16, 0.96], [0.11, 1.02], [0.05, 1.05], [0, 1.055]]), 48),
    wood,
  );
  const base = new THREE.Mesh(
    new THREE.LatheGeometry(v([[0, 0.05], [0.3, 0.05], [0.305, 0.07], [0.305, 0.17], [0.29, 0.2], [0.2, 0.235], [0.12, 0.27], [0.09, 0.3], [0, 0.3]]), 64),
    wood,
  );
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.312, 0.312, 0.035, 64), brass);
  ring.position.y = 0.12;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.03, 32), brass);
  collar.position.y = 0.31;
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(SEAL_R * PAPER_W, SEAL_R * PAPER_W, 0.05, 64), rubber);
  pad.position.y = 0.025;
  group.add(handle, base, ring, collar, pad);
  group.rotation.x = Math.PI / 2; // lathe +Y → sheet +Z, so the pad meets the paper
  const holder = new THREE.Group();
  holder.add(group);
  holder.position.set((SEAL_UV.x - 0.5) * PAPER_W, (SEAL_UV.y - 0.5) * PAPER_H, 4);
  holder.visible = false;
  return holder;
}

/** Soft round shadow for the desk, drawn once. */
function blobTexture() {
  const [c, g] = makeCanvas(128, 128);
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, "rgba(0,0,0,0.85)");
  grd.addColorStop(0.55, "rgba(0,0,0,0.35)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Where the copy leaves room for the deed on a portrait screen (fractions of the viewport). */
function useHeroBand() {
  const band = useRef({ top: 0.55, bottom: 0.85 });
  useEffect(() => {
    const hero = document.querySelector<HTMLElement>(".hero");
    const copy = hero?.querySelector<HTMLElement>(".hero-copy");
    const ctas = hero?.querySelector<HTMLElement>(".hero-ctas");
    const foot = hero?.querySelector<HTMLElement>(".hero-foot");
    if (!hero || !copy || !ctas) return;
    const measure = () => {
      const vh = window.innerHeight;
      // layout offsets, not rects, so the copy's own intro transforms don't skew this
      const copyEnd = copy.offsetTop + ctas.offsetTop + ctas.offsetHeight;
      const footTop = foot ? foot.offsetTop : vh;
      band.current = { top: copyEnd / vh, bottom: Math.max(copyEnd, footTop) / vh };
    };
    measure();
    const ro = new ResizeObserver(measure);
    [hero, ...hero.querySelectorAll(".hero-title, .hero-sub, .hero-foot")].forEach((n) => ro.observe(n));
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return band;
}

function Deed({ fonts }: { fonts: SceneFonts }) {
  const lang = useLang();
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const rig = useRef<THREE.Group>(null);
  const sheet = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const band = useHeroBand();
  const state = useRef({ p: 0, px: 0, py: 0 });

  // three.js objects are created once and mutated every frame, so they live behind a ref
  const [res] = useState(() => ({
    material: createPaperMaterial(),
    geometry: new THREE.PlaneGeometry(PAPER_W, PAPER_H, 48, 68),
    stamp: buildStamp(),
    blob: blobTexture(),
    tmp: new THREE.Vector3(),
  }));
  const resRef = useRef(res);
  const textures = useMemo(
    () =>
      new LangTextures(
        (l) => ({
          paper: { canvas: drawPaper(fonts, l), srgb: true },
          ink: { canvas: drawInk(fonts, l) },
          seal: { canvas: drawSeal(fonts, l) },
        }),
        document.documentElement.dataset.lang === "en" ? "en" : "ta",
        Math.min(8, gl.capabilities.getMaxAnisotropy()),
      ),
    [fonts, gl],
  );

  const texRef = useRef(textures);
  useEffect(() => {
    texRef.current = textures;
    textures.setLang(lang);
  }, [lang, textures]);

  useEffect(() => () => textures.dispose(), [textures]);
  useEffect(() => {
    const { material, geometry, blob, stamp } = resRef.current;
    material.uniforms.uLampPos.value.copy(LAMP.bulb);
    return () => {
      material.dispose();
      geometry.dispose();
      blob.dispose();
      stamp.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
    };
  }, []);

  useFrame(({ clock }, dt) => {
    const { material, stamp, tmp } = resRef.current;
    const textures = texRef.current;
    const u = material.uniforms;
    const time = clock.elapsedTime;
    u.uTime.value = time;
    u.uPaperA.value = textures.a.paper;
    u.uInkA.value = textures.a.ink;
    u.uSealA.value = textures.a.seal;
    u.uPaperB.value = textures.b.paper;
    u.uInkB.value = textures.b.ink;
    u.uSealB.value = textures.b.seal;
    u.uMix.value = textures.mix.value;

    const s = state.current;
    s.p += (heroBus.progress - s.p) * Math.min(1, dt * 7);
    const p = s.p;
    const intro = easeOut(heroBus.intro);

    // tilt toward the pointer, or with the phone (gyroscope) when it reports
    const src = live.tilt ?? live.pointer;
    s.px += (src.x - s.px) * Math.min(1, dt * 3);
    s.py += (src.y - s.py) * Math.min(1, dt * 3);

    // ---- framing: same poses as the 2D-era hero, in the hero frame's own space ----
    const aspect = size.width / size.height;
    const halfW = HALF_H * aspect;
    const portrait = aspect < 1.05;
    const narrowLandscape = !portrait && size.width < 900;
    let scale = narrowLandscape ? 0.84 : 1;
    let restY = narrowLandscape ? -0.45 : -0.05;
    if (portrait) {
      const toY = (f: number) => HALF_H * (1 - 2 * f);
      const PROJ = PAPER_H * 0.95;
      const widthFit = Math.min(1, halfW / 1.45);
      const top = band.current.top + 0.03;
      const bottom = band.current.bottom - 0.03;
      const fit = Math.min(widthFit, ((toY(top) - toY(bottom)) * 0.92) / PROJ);
      if (fit >= 0.62 * widthFit) {
        scale = fit;
        restY = (toY(top) + toY(bottom)) / 2;
      } else {
        scale = widthFit * 0.86;
        restY = toY(top) - (PROJ * scale) / 2;
      }
    }
    const pose0 = portrait
      ? { x: 0.12, y: restY, z: 0, rx: -0.36, ry: -0.22, rz: -0.08 }
      : { x: halfW * (narrowLandscape ? 0.55 : 0.4), y: restY, z: 0, rx: -0.16, ry: -0.5, rz: -0.08 };
    const pose1 = { x: portrait ? 0 : halfW * 0.17, y: portrait ? -0.1 : 0.05, z: portrait ? -0.4 : 1.25, rx: -0.9, ry: 0, rz: 0.05 };
    const pose2 = portrait
      ? { x: 0, y: 1.25, z: -1.2, rx: -0.42, ry: 0.2, rz: 0.04 }
      : { x: -halfW * 0.36, y: 0, z: -0.4, rx: -0.28, ry: 0.55, rz: 0.08 };
    const t1 = easeInOut(range(p, 0.04, 0.3));
    const t2 = easeInOut(range(p, 0.62, 0.95));
    const pick = (k: keyof typeof pose0) => lerp(lerp(pose0[k], pose1[k], t1), pose2[k], t2);

    const sh = sheet.current!;
    const introLift = (1 - intro) * -1.4;
    const idle = 1 - t1 * (1 - t2);
    sh.position.set(pick("x"), pick("y") + introLift + Math.sin(time * 0.7) * 0.05 * idle, pick("z"));
    sh.rotation.set(pick("rx") + (1 - intro) * 0.6, pick("ry") + (1 - intro) * -0.4, pick("rz"));
    sh.scale.setScalar(scale);
    rig.current!.rotation.set(s.py * 0.1, s.px * 0.16, 0);

    u.uOpacity.value = clamp(heroBus.intro * 2.2);
    u.uWave.value = lerp(1, 0.15, t1 * (1 - t2));
    u.uCurl.value = lerp(1, 0.2, t1 * (1 - t2));
    u.uWrite.value = Math.max(easeInOut(range(heroBus.intro, 0.25, 1)), range(p, 0, 0.14));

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
    stamp.visible = visible;
    stamp.position.z = z;
    stamp.rotation.set(-Math.min(z, 3) * 0.06, Math.min(z, 3) * 0.05, -0.18 + z * 0.08);
    stamp.scale.set(1, 1, 1 - contact * 0.07);
    u.uStampVis.value = visible ? 1 : 0;
    u.uStampH.value = clamp(z / 2.6);
    u.uPress.value = contact;
    u.uSealAmt.value = easeOut(range(p, 0.435, 0.5));

    // ---- the deed's shadow on the desk, cast away from the lamp ----
    sh.getWorldPosition(tmp);
    const b = shadow.current!;
    const height = Math.max(0.2, tmp.y);
    b.position.set(tmp.x + (tmp.x - LAMP.bulb.x) * 0.18, 0.012, tmp.z + (tmp.z - LAMP.bulb.z) * 0.18 + 0.2);
    b.scale.setScalar(scale * (1.6 + height * 0.35));
    (b.material as THREE.MeshBasicMaterial).opacity = clamp(0.75 - height * 0.12) * u.uOpacity.value;
  });

  return (
    <>
      <group position={HERO_FRAME.origin} rotation-x={HERO_FRAME.tilt}>
        <group ref={rig}>
          <group ref={sheet}>
            <mesh geometry={res.geometry} material={res.material} />
            <primitive object={res.stamp} />
          </group>
        </group>
      </group>
      <mesh ref={shadow} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.3, 1.7]} />
        <meshBasicMaterial map={res.blob} transparent depthWrite={false} opacity={0} />
      </mesh>
    </>
  );
}

const dustVert = /* glsl */ `
uniform float uTime;
uniform float uPixel;
attribute float aSeed;
varying float vAlpha;
void main() {
  vec3 p = position;
  p.y = mod(p.y + uTime * (0.04 + aSeed * 0.06), 4.0);
  p.x += sin(uTime * 0.3 + aSeed * 20.0) * 0.15;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (1.5 + aSeed * 3.0) * uPixel * (6.0 / -mv.z);
  vAlpha = 0.25 + 0.5 * aSeed;
}
`;
const dustFrag = /* glsl */ `
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(1.0, 0.84, 0.6, smoothstep(0.5, 0.0, d) * vAlpha * 0.5);
}
`;

/** Dust drifting through the lamp's light. */
function Dust() {
  const dpr = useThree((s) => s.viewport.dpr);
  const [dust] = useState(() => {
    const n = 220;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    let a = 3;
    const r = () => ((a = (a * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < n; i++) {
      pos[i * 3] = LAMP.bulb.x + 0.5 + (r() - 0.3) * 6;
      pos[i * 3 + 1] = r() * 4;
      pos[i * 3 + 2] = (r() - 0.5) * 4;
      seed[i] = r();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const material = new THREE.ShaderMaterial({
      vertexShader: dustVert,
      fragmentShader: dustFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPixel: { value: 1 } },
    });
    return { geometry, material };
  });
  const dustRef = useRef(dust);
  useEffect(
    () => () => {
      dustRef.current.geometry.dispose();
      dustRef.current.material.dispose();
    },
    [],
  );
  useFrame(({ clock }) => {
    const u = dustRef.current.material.uniforms;
    u.uTime.value = clock.elapsedTime;
    u.uPixel.value = dpr;
  });
  return <points geometry={dust.geometry} material={dust.material} />;
}

/** 0 · HERO — the floating sale deed under the lamp. */
export function HeroMoment() {
  const fonts = useSceneFonts();
  return (
    <>
      {fonts && <Deed fonts={fonts} />}
      <Dust />
    </>
  );
}
