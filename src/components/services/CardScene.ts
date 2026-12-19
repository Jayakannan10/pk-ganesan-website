import * as THREE from "three";

/**
 * Sevaigal (services) "card rail", driven by scroll progress 0 → 1.
 *
 * Each card enters far away, flies along a curved 3D rail that sweeps past the camera,
 * then leaves the rail and arcs (quadratic bezier, slight roll) into its grid slot.
 * The grid slots come from the real DOM cards: once every card has landed (FORMED_AT),
 * the clickable DOM cards fade in exactly on top of their WebGL copies.
 */

export type CardSpec = {
  /** painted face of the card */
  face: HTMLCanvasElement;
  /** DOM card size and centre, in stage px */
  w: number;
  h: number;
  x: number;
  y: number;
};

const CFG = {
  FOV: 42,
  CAM_Z: 9,
  CARD_W: 3.4,
  SPACING: 0.13,
  RAIL_SPAN: 1.7,
  FLY_SPAN: 0.35,
  HOLD: 0.12,
};

const RAIL: [number, number, number][] = [
  [0, 3, -60],
  [-10, 2, -34],
  [-12, 0.5, -14],
  [-7, -0.4, -1],
  [0, -0.8, 3.2],
  [7, -0.4, -1],
  [12, 0.6, -12],
  [9, 1.6, -26],
  [2, 2.2, -34],
];

/** css px radius of the DOM card, so the settled copy has the same corners */
const DOM_RADIUS_PX = 28;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const inOut3 = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const totalSpan = (n: number) => CFG.RAIL_SPAN + CFG.FLY_SPAN + (n - 1) * CFG.SPACING + CFG.HOLD;

/** Progress at which the last card has landed. */
export const formedAt = (n: number) => (totalSpan(n) - CFG.HOLD) / totalSpan(n);

function cardState(progress: number, i: number, n: number) {
  const t = clamp01(progress) * totalSpan(n) - i * CFG.SPACING;
  return {
    rail: clamp01(t / CFG.RAIL_SPAN),
    fly: clamp01((t - CFG.RAIL_SPAN) / CFG.FLY_SPAN),
    opacity: t <= 0 ? 0 : Math.min(1, t / 0.12),
  };
}

const cardVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const cardFrag = /* glsl */ `
  uniform sampler2D map;
  uniform float uOpacity;
  uniform float uHover;
  uniform float uSettle;
  uniform float uAspect;
  uniform float uRadius;
  uniform vec3 uRimHot;
  varying vec2 vUv;

  float rbox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 uv = vUv;
    if (!gl_FrontFacing) uv.x = 1.0 - uv.x;            // the back reads the right way round
    vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);
    float d = rbox(p, vec2(uAspect * 0.5, 0.5), uRadius);
    float mask = 1.0 - smoothstep(-0.003, 0.003, d);
    if (mask < 0.01) discard;

    vec4 tex = texture2D(map, uv);
    vec3 col = tex.rgb;
    float fx = 1.0 - uSettle;                            // glass effects fade out as the card lands
    col *= mix(0.82 + 0.28 * uHover, 1.0, uSettle);
    col += vec3(1.0) * 0.07 * fx * smoothstep(0.55, 1.0, uv.y) * (1.0 - uv.x * 0.6);   // top sheen
    col += uRimHot * 0.18 * uHover * smoothstep(0.45, 0.0, uv.y);                      // under-glow
    float rim = smoothstep(-0.022, -0.004, d);
    col = mix(col, mix(vec3(0.75, 0.75, 0.8), uRimHot, uHover), rim * (0.35 + 0.35 * uHover) * fx);
    gl_FragColor = vec4(col, mask * uOpacity);
    #include <colorspace_fragment>
  }
`;

const dustVert = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uTravel;
  uniform float uDepth;
  uniform float uNear;
  uniform float uCam;
  uniform float uPx;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    float z = mod(p.z - uTravel - uTime * 0.3, uDepth);
    p.z = uNear - z;
    p.x += sin(uTime * 0.21 + aSeed * 6.2831) * 0.3;
    p.y += cos(uTime * 0.17 + aSeed * 6.2831) * 0.26;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(140.0, aSize * uPx * (uCam / -mv.z));
    float farFade = 1.0 - smoothstep(uDepth * 0.55, uDepth, z);
    float nearFade = smoothstep(0.0, 2.5, z);
    vAlpha = farFade * nearFade * (0.45 + 0.55 * fract(aSeed * 13.7));
    vColor = aColor;
  }
`;

const dustFrag = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor, a * a * vAlpha);
  }
`;

type Slot = { x: number; y: number; side: number; vert: number };

type Card = {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  tex: THREE.CanvasTexture | null;
  slot: Slot;
  hover: number;
};

export class CardScene {
  /** called when the smoothed progress crosses the "all cards landed" point */
  onFormed: ((formed: boolean) => void) | null = null;
  /** called when the hovered card changes (-1 for none) */
  onHover: ((index: number) => void) | null = null;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(CFG.FOV, 1, 0.1, 200);
  private curve = new THREE.CatmullRomCurve3(RAIL.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  private geo = new THREE.PlaneGeometry(1, 1);
  private cards: Card[] = [];
  private cellW = 1;
  private cellH = 1;
  private aspect = 16 / 9;
  private W = 1;
  private H = 1;
  private pxToWorld = 1;
  private dustGeo: THREE.BufferGeometry;
  private dustMat: THREE.ShaderMaterial;
  private raycaster = new THREE.Raycaster();
  private pointer: THREE.Vector2 | null = null;
  private hovered = -1;
  private formed = false;
  private target = 0;
  private progress = 0;
  private raf = 0;
  private running = false;
  private last = 0;
  private t0 = performance.now();

  // scratch
  private pos = new THREE.Vector3();
  private tan = new THREE.Vector3();
  private flat = new THREE.Vector3();
  private normal = new THREE.Vector3();
  private side = new THREE.Vector3();
  private end = new THREE.Vector3();
  private ctrl = new THREE.Vector3();
  private cell = new THREE.Vector3();
  private basis = new THREE.Matrix4();
  private qRail = new THREE.Quaternion();
  private qRoll = new THREE.Quaternion();
  private qI = new THREE.Quaternion();
  private UP = new THREE.Vector3(0, 1, 0);
  private Z = new THREE.Vector3(0, 0, 1);

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera.position.set(0, 0, CFG.CAM_Z);
    this.camera.lookAt(0, 0, 0);

    // drifting light in the three brand colours
    const N = 640;
    const pos = new Float32Array(N * 3);
    const size = new Float32Array(N);
    const seed = new Float32Array(N);
    const col = new Float32Array(N * 3);
    const palette = [new THREE.Color("#8fcfa5"), new THREE.Color("#8b5cf6"), new THREE.Color("#e8dcc4"), new THREE.Color("#f6efe0")];
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() * 2 - 1) * 24;
      pos[i * 3 + 1] = (Math.random() * 2 - 1) * 14;
      pos[i * 3 + 2] = Math.random() * 70;
      size[i] = Math.random() < 0.06 ? 26 + Math.random() * 46 : 2 + Math.random() * 5;
      seed[i] = Math.random();
      const c = palette[Math.random() < 0.12 ? 3 : Math.floor(Math.random() * 3)];
      col.set([c.r, c.g, c.b], i * 3);
    }
    this.dustGeo = new THREE.BufferGeometry();
    this.dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.dustGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    this.dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    this.dustGeo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    this.dustMat = new THREE.ShaderMaterial({
      vertexShader: dustVert,
      fragmentShader: dustFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uTravel: { value: 0 },
        uDepth: { value: 70 },
        uNear: { value: CFG.CAM_Z - 1.5 },
        uCam: { value: CFG.CAM_Z },
        uPx: { value: 1 },
      },
    });
    const dust = new THREE.Points(this.dustGeo, this.dustMat);
    dust.frustumCulled = false;
    dust.renderOrder = -100000;
    this.scene.add(dust);
  }

  resize(w: number, h: number) {
    this.W = Math.max(1, w);
    this.H = Math.max(1, h);
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const px = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
    this.renderer.setPixelRatio(px);
    this.renderer.setSize(this.W, this.H, false);
    this.camera.aspect = this.W / this.H;
    this.camera.updateProjectionMatrix();
    const viewH = 2 * CFG.CAM_Z * Math.tan(THREE.MathUtils.degToRad(CFG.FOV / 2));
    this.pxToWorld = viewH / this.H;
    this.dustMat.uniforms.uPx.value = px;
    this.draw(0);
  }

  /** Faces and grid slots, measured from the DOM cards (3 columns). */
  setCards(specs: CardSpec[]) {
    const k = this.pxToWorld;
    const cols = 3;
    const rows = Math.ceil(specs.length / cols);
    specs.forEach((s, i) => {
      let c = this.cards[i];
      if (!c) {
        const mat = new THREE.ShaderMaterial({
          vertexShader: cardVert,
          fragmentShader: cardFrag,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          uniforms: {
            map: { value: null },
            uOpacity: { value: 0 },
            uHover: { value: 0 },
            uSettle: { value: 0 },
            uAspect: { value: 16 / 9 },
            uRadius: { value: 0.14 },
            uRimHot: { value: new THREE.Color("#a78bfa") },
          },
        });
        const mesh = new THREE.Mesh(this.geo, mat);
        mesh.userData.index = i;
        this.scene.add(mesh);
        c = { mesh, mat, tex: null, slot: { x: 0, y: 0, side: 0, vert: 0 }, hover: 0 };
        this.cards.push(c);
      }
      const tex = new THREE.CanvasTexture(s.face);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      c.tex?.dispose();
      c.tex = tex;
      c.mat.uniforms.map.value = tex;

      const col = i % cols;
      const row = Math.floor(i / cols);
      c.slot = {
        x: (s.x - this.W / 2) * k,
        y: (this.H / 2 - s.y) * k,
        side: col === 0 ? -1 : col === cols - 1 ? 1 : 0,
        vert: row === 0 ? 1 : row === rows - 1 ? -1 : 0,
      };
      this.cellW = s.w * k;
      this.cellH = s.h * k;
      this.aspect = s.w / s.h;
      c.mat.uniforms.uAspect.value = this.aspect;
    });
    this.draw(0);
  }

  /** Scroll position; eased towards each frame while running, applied directly otherwise. */
  setProgress(p: number) {
    this.target = clamp01(p);
    if (!this.running) {
      this.progress = this.target;
      this.draw(0);
    }
  }

  /** Pointer in NDC, or null when it leaves the stage. */
  setPointer(ndc: { x: number; y: number } | null) {
    this.pointer = ndc ? new THREE.Vector2(ndc.x, ndc.y) : null;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.progress += (this.target - this.progress) * (1 - Math.exp(-7 * dt));
      if (Math.abs(this.target - this.progress) < 1e-5) this.progress = this.target;
      this.draw(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private draw(dt: number) {
    const n = this.cards.length;
    const p = this.progress;
    const railScaleW = CFG.CARD_W;
    const railScaleH = CFG.CARD_W / this.aspect;
    const radiusGrid = DOM_RADIUS_PX / Math.max(1, this.cellH / this.pxToWorld);

    // hover: only while the cards are still WebGL (afterwards the DOM cards take the pointer)
    let hit = -1;
    const formed = n > 0 && p >= formedAt(n) - 1e-4;
    if (this.pointer && !formed) {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(
        this.cards.filter((c) => c.mesh.visible).map((c) => c.mesh),
        false,
      );
      if (hits.length) hit = hits[0].object.userData.index as number;
    }
    if (hit !== this.hovered) {
      this.hovered = hit;
      this.onHover?.(hit);
    }
    if (formed !== this.formed) {
      this.formed = formed;
      this.onFormed?.(formed);
    }

    this.cards.forEach((c, i) => {
      const st = cardState(p, i, n);
      const m = c.mesh;

      // rail pose: on the curve, upright, turned to face the camera side
      this.curve.getPointAt(st.rail, this.pos);
      this.curve.getTangentAt(st.rail, this.tan);
      this.flat.set(this.tan.x, 0, this.tan.z);
      if (this.flat.lengthSq() < 1e-6) this.flat.set(1, 0, 0);
      this.flat.normalize();
      this.normal.crossVectors(this.flat, this.UP).normalize();
      if (this.normal.z < 0) this.normal.negate();
      this.side.crossVectors(this.UP, this.normal).normalize();
      this.basis.makeBasis(this.side, this.UP, this.normal);
      this.qRail.setFromRotationMatrix(this.basis);

      let sw = railScaleW;
      let sh = railScaleH;
      let settle = 0;
      if (st.fly <= 0) {
        m.position.copy(this.pos);
        m.quaternion.copy(this.qRail);
      } else {
        // leave the rail and arc into the grid slot, swinging outward and toward the camera
        this.curve.getPointAt(1, this.end);
        const s = c.slot;
        this.cell.set(s.x, s.y, 0);
        this.ctrl.set(s.x + s.side * this.cellW * 0.9, s.y + s.vert * this.cellH * 1.6, 1.2);
        const e = inOut3(st.fly);
        const u = 1 - e;
        m.position
          .copy(this.end)
          .multiplyScalar(u * u)
          .addScaledVector(this.ctrl, 2 * u * e)
          .addScaledVector(this.cell, e * e);
        m.quaternion.copy(this.qRail).slerp(this.qI, e);
        this.qRoll.setFromAxisAngle(this.Z, Math.sin(Math.PI * e) * 0.18 * (s.side || s.vert || 1));
        m.quaternion.multiply(this.qRoll);
        sw = THREE.MathUtils.lerp(railScaleW, this.cellW, e);
        sh = THREE.MathUtils.lerp(railScaleH, this.cellH, e);
        settle = e;
      }

      c.hover += ((hit === i ? 1 : 0) - c.hover) * (1 - Math.exp(-10 * dt));
      const grow = 1 + c.hover * 0.05;
      m.scale.set(sw * grow, sh * grow, 1);
      m.renderOrder = Math.round(m.position.z * 100);

      const u = c.mat.uniforms;
      u.uOpacity.value = st.opacity;
      u.uHover.value = c.hover;
      u.uSettle.value = settle;
      u.uRadius.value = THREE.MathUtils.lerp(0.14, radiusGrid, settle);
      m.visible = st.opacity > 0.001;
    });

    const du = this.dustMat.uniforms;
    du.uTime.value = (performance.now() - this.t0) / 1000;
    du.uTravel.value = p * 32;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.stop();
    this.cards.forEach((c) => {
      c.tex?.dispose();
      c.mat.dispose();
    });
    this.geo.dispose();
    this.dustGeo.dispose();
    this.dustMat.dispose();
    this.renderer.dispose();
  }
}
