"use client";

import { Bloom, DepthOfField, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { HERO_FRAME } from "./path";

/**
 * Subtle film finish: the lamp bulb blooms, the edges fall into shadow, a touch of grain.
 * Depth of field only on the highest tier, focused on the hero deed.
 */
export function Effects({ dof, multisampling }: { dof: boolean; multisampling: number }) {
  return (
    <EffectComposer multisampling={multisampling}>
      <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.82} luminanceSmoothing={0.2} />
      <>{dof && <DepthOfField target={HERO_FRAME.origin.toArray()} focalLength={0.06} bokehScale={1.6} />}</>
      <Noise opacity={0.035} premultiply blendFunction={BlendFunction.ADD} />
      <Vignette offset={0.22} darkness={0.72} />
    </EffectComposer>
  );
}
