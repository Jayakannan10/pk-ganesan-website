"use client";

import * as THREE from "three";
import { INK_COLOR, PAPER_H, PAPER_W, SEAL_COLOR, SEAL_R, SEAL_UV, TEX_H } from "../art/deed";

/**
 * Deed paper. Everything is done in the shader so there are no image files:
 *  - vertex: idle wave, a lifted corner and top edge (curl), and the dent the seal presses
 *  - fragment: printed form + handwriting written line by line (uWrite) + seal impression,
 *    a deckled edge, fibre grain that only shows under raking light, and the lamp's warm light.
 * Two texture sets (A/B) cross-fade with uMix when the language changes ("ink fade").
 */

const vert = /* glsl */ `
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

const frag = /* glsl */ `
uniform sampler2D uPaperA;
uniform sampler2D uInkA;
uniform sampler2D uSealA;
uniform sampler2D uPaperB;
uniform sampler2D uInkB;
uniform sampler2D uSealB;
uniform float uMix;
uniform float uWrite;
uniform float uSealAmt;
uniform float uStampH;
uniform float uStampVis;
uniform float uOpacity;
uniform float uAspect;
uniform vec2 uSealUv;
uniform float uSealR;
uniform float uSealRot;
uniform vec3 uLampPos;
uniform vec3 uLampColor;
uniform vec3 uFill;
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
  // deckled edge: a ragged, slightly darkened border cut out of the alpha
  vec2 size = vec2(${PAPER_W.toFixed(3)}, ${PAPER_H.toFixed(3)});
  vec2 e2 = min(vUv, 1.0 - vUv) * size;
  float edge = min(e2.x, e2.y);
  float rag = 0.006 + noise(vUv * vec2(70.0, 99.0)) * 0.012 + noise(vUv * vec2(260.0, 367.0)) * 0.006;
  float cut = smoothstep(rag - 0.003, rag + 0.002, edge);
  if (cut < 0.01) discard;

  vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 paper = mix(texture2D(uPaperA, vUv).rgb, texture2D(uPaperB, vUv).rgb, uMix);
  vec3 col = paper;

  if (gl_FrontFacing) {
    // ink is written line by line, in reading order
    float bands = ${(TEX_H / 44).toFixed(1)};
    float row = floor((1.0 - vUv.y) * bands);
    float order = (row + vUv.x) / bands;
    float writeHead = mix(0.2, 0.97, uWrite);
    float reveal = 1.0 - smoothstep(writeHead - 0.004, writeHead, order);
    float ink = mix(texture2D(uInkA, vUv).a, texture2D(uInkB, vUv).a, uMix) * reveal;
    // during a language change the old writing fades out before the new one fades in
    ink *= 1.0 - sin(uMix * 3.14159) * 0.85;
    col = mix(col, uInkColor, ink * 0.9);

    // seal impression, with uneven ink pickup
    vec2 d = (vUv - uSealUv) * vec2(1.0, uAspect) / uSealR;
    float c = cos(uSealRot), s = sin(uSealRot);
    d = mat2(c, -s, s, c) * d;
    vec2 suv = d * 0.5 + 0.5;
    if (suv.x > 0.0 && suv.x < 1.0 && suv.y > 0.0 && suv.y < 1.0) {
      float seal = mix(texture2D(uSealA, suv).a, texture2D(uSealB, suv).a, uMix);
      float grit = noise(vUv * 90.0) * 0.6 + noise(vUv * 340.0) * 0.4;
      float press = smoothstep(0.18, 0.55, grit + 0.42 - length(d) * 0.18);
      seal *= press * uSealAmt;
      col = mix(col, uSealColor, seal * 0.85);
    }

    // soft contact shadow under the stamp
    float sd = length((vUv - uSealUv) * vec2(1.0, uAspect));
    float rad = mix(0.15, 0.55, uStampH);
    col *= 1.0 - (1.0 - smoothstep(0.0, rad, sd)) * (1.0 - uStampH * 0.85) * 0.5 * uStampVis;
  } else {
    N = -N;
    col = paper * 0.86;
  }

  // aged, slightly darker towards the deckle
  col *= mix(0.82, 1.0, smoothstep(0.0, 0.07, edge));

  // the lamp: warm light raking across the sheet; fibres catch it at grazing angles
  vec3 L = normalize(uLampPos - vWorld);
  float ndl = dot(N, L);
  float grain = noise(vUv * vec2(520.0, 735.0)) - 0.5;
  float rake = 1.0 - abs(ndl);
  float diff = max(ndl, 0.0) + grain * 0.22 * rake;
  float dist = length(uLampPos - vWorld);
  float fall = 1.0 / (1.0 + dist * dist * 0.03);
  vec3 V = normalize(cameraPosition - vWorld);
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), 30.0) * 0.06;
  vec3 light = uFill + uLampColor * diff * fall;
  col = col * light + spec * uLampColor;

  gl_FragColor = vec4(col, uOpacity * cut);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function createPaperMaterial() {
  const empty = new THREE.Texture();
  return new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    side: THREE.DoubleSide,
    transparent: true,
    uniforms: {
      uPaperA: { value: empty },
      uInkA: { value: empty },
      uSealA: { value: empty },
      uPaperB: { value: empty },
      uInkB: { value: empty },
      uSealB: { value: empty },
      uMix: { value: 0 },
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
      uSealUv: { value: new THREE.Vector2(SEAL_UV.x, SEAL_UV.y) },
      uSealR: { value: SEAL_R },
      uSealRot: { value: -0.18 },
      uLampPos: { value: new THREE.Vector3(-3, 3, 1) },
      uLampColor: { value: new THREE.Color("#ffd29a").multiplyScalar(1.15) },
      uFill: { value: new THREE.Color("#5f6f66").multiplyScalar(0.55) },
      uInkColor: { value: new THREE.Color(INK_COLOR) },
      uSealColor: { value: new THREE.Color(SEAL_COLOR) },
    },
  });
}
