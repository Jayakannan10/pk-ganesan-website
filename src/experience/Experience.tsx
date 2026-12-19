"use client";

import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { CameraRig, Governor } from "./CameraRig";
import { Effects } from "./Effects";
import { HeroMoment } from "./moments/HeroMoment";
import { FOV, POSES } from "./path";
import { TIERS } from "./quality";
import { live, useStage } from "./store";
import { Desk } from "./world/Desk";
import { Lamp } from "./world/Lamp";

const NIGHT = "#08110c";

/*
 * @react-three/fiber (9.8, latest) still creates a THREE.Clock in its internal store, which
 * three.js now reports as deprecated. This app's own timing uses that store's clock only via
 * fiber; there is nothing to replace on our side, so route three's console through its own
 * hook and drop just that one message. Every other three.js log, warning and error passes on.
 */
THREE.setConsoleFunction((type: string, message: unknown, ...params: unknown[]) => {
  if (type === "warn" && typeof message === "string" && message.startsWith("THREE.Clock: This module has been deprecated")) return;
  const out = type === "error" ? console.error : type === "warn" ? console.warn : console.log;
  out(message, ...params);
});

/** Pointer (mouse; touch on iOS) and Android gyroscope into `live`, for the tilt effects. */
function usePointerAndTilt() {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      live.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      live.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    // Android reports orientation without asking; iOS needs a permission prompt, so it uses touch instead.
    const needsPermission =
      typeof DeviceOrientationEvent !== "undefined" &&
      typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission === "function";
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      live.tilt = {
        x: Math.max(-1, Math.min(1, e.gamma / 35)),
        y: Math.max(-1, Math.min(1, (e.beta - 45) / 35)),
      };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    if (!needsPermission && window.matchMedia("(pointer: coarse)").matches) {
      window.addEventListener("deviceorientation", onTilt, { passive: true });
    }
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, []);
}

/**
 * "The Living Deed": one fixed WebGL scene behind the whole page — a deed writer's desk at
 * night under a brass lamp. The DOM content scrolls over it; the camera follows the scroll.
 */
export default function Experience() {
  const tier = useStage((s) => s.tier);
  const q = TIERS[tier];
  usePointerAndTilt();

  useEffect(() => {
    const root = document.documentElement;
    return () => root.classList.remove("has-3d");
  }, []);

  return (
    <Canvas
      aria-hidden="true"
      className="stage-canvas"
      style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }}
      eventSource={typeof document !== "undefined" ? document.body : undefined}
      eventPrefix="client"
      dpr={q.dpr}
      shadows={q.shadows ? { type: THREE.PCFShadowMap } : false}
      gl={{ antialias: q.aa && !q.post, powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ fov: FOV, near: 0.1, far: 90, position: POSES.top.pos.toArray() }}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        scene.background = new THREE.Color(NIGHT);
        scene.fog = new THREE.Fog(NIGHT, 12, 30);
        document.documentElement.classList.add("has-3d");
      }}
    >
      <Governor />
      <CameraRig />
      <ambientLight color="#9fb5a6" intensity={0.22} />
      <hemisphereLight args={["#2b4a38", "#120a05", 0.35]} />
      <Desk shadows={q.shadows} />
      <Lamp shadows={q.shadows} />
      <HeroMoment />
      {q.post && <Effects dof={q.dof} multisampling={tier === "high" ? 4 : 0} />}
    </Canvas>
  );
}
