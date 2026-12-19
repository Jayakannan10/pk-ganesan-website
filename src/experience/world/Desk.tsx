"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { makeCanvas } from "../canvasText";

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Dark walnut, drawn in code: long grain lines with a few slow waves and pores. */
function woodTexture() {
  const [c, g] = makeCanvas(1024, 512);
  const r = rng(7);
  g.fillStyle = "#24160d";
  g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 260; i++) {
    const y0 = r() * 512;
    const amp = 2 + r() * 10;
    const freq = 0.004 + r() * 0.01;
    const light = r() > 0.5;
    g.strokeStyle = light ? `rgba(120,78,44,${0.05 + r() * 0.12})` : `rgba(8,4,2,${0.1 + r() * 0.2})`;
    g.lineWidth = 0.6 + r() * 2.4;
    g.beginPath();
    for (let x = 0; x <= 1024; x += 16) {
      const y = y0 + Math.sin(x * freq + i) * amp + Math.sin(x * freq * 3.1) * amp * 0.3;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.25})`;
    g.fillRect(r() * 1024, r() * 512, 1 + r() * 3, 0.8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(7, 2.2);
  t.anisotropy = 8;
  return t;
}

/** Green leather blotter with a pressed border and stitching. */
function blotterTexture() {
  const [c, g] = makeCanvas(1024, 640);
  const r = rng(3);
  g.fillStyle = "#16301f";
  g.fillRect(0, 0, 1024, 640);
  for (let i = 0; i < 9000; i++) {
    const v = r();
    g.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.012 + r() * 0.02})` : `rgba(0,0,0,${0.05 + r() * 0.06})`;
    g.fillRect(r() * 1024, r() * 640, 1 + r() * 2, 1 + r() * 2);
  }
  g.strokeStyle = "rgba(0,0,0,0.45)";
  g.lineWidth = 10;
  g.strokeRect(22, 22, 980, 596);
  g.strokeStyle = "rgba(214,190,140,0.32)";
  g.lineWidth = 2;
  g.setLineDash([10, 8]);
  g.strokeRect(40, 40, 944, 560);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function Desk({ shadows }: { shadows: boolean }) {
  const { wood, blotter } = useMemo(() => ({ wood: woodTexture(), blotter: blotterTexture() }), []);
  useEffect(
    () => () => {
      wood.dispose();
      blotter.dispose();
    },
    [wood, blotter],
  );

  return (
    <group>
      {/* the desk top runs the length of the camera's route */}
      <mesh rotation-x={-Math.PI / 2} position={[17, 0, -2]} receiveShadow={shadows}>
        <planeGeometry args={[64, 26]} />
        <meshStandardMaterial map={wood} roughness={0.5} metalness={0.05} color="#b08a6a" />
      </mesh>
      {/* blotter under the hero deed */}
      <mesh rotation-x={-Math.PI / 2} position={[0.4, 0.006, 0.4]} receiveShadow={shadows}>
        <planeGeometry args={[7.2, 4.5]} />
        <meshStandardMaterial map={blotter} roughness={0.85} metalness={0} />
      </mesh>
    </group>
  );
}
