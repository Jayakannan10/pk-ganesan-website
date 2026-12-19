"use client";

import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { LAMP } from "../path";

/**
 * A brass banker's lamp with a green glass shade, built from lathes and cylinders.
 * The spotlight under the shade is the scene's key light (warm, raking across the desk).
 */
export function Lamp({ shadows }: { shadows: boolean }) {
  const parts = useMemo(() => {
    const brass = new THREE.MeshStandardMaterial({ color: "#b8893f", metalness: 1, roughness: 0.32 });
    const glass = new THREE.MeshStandardMaterial({
      color: "#1d5a37",
      metalness: 0.1,
      roughness: 0.18,
      emissive: "#0d3a20",
      emissiveIntensity: 0.6,
      side: THREE.DoubleSide,
    });
    const bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd9a0").multiplyScalar(3), toneMapped: false });

    const baseProfile = [
      [0, 0], [0.62, 0], [0.64, 0.03], [0.6, 0.08], [0.42, 0.12], [0.2, 0.17], [0.09, 0.24], [0.07, 0.3], [0, 0.3],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const base = new THREE.LatheGeometry(baseProfile, 48);
    const headY = LAMP.bulb.y + 0.18;
    const stem = new THREE.CylinderGeometry(0.045, 0.05, headY - 0.25, 20);
    const reach = Math.hypot(LAMP.bulb.x - LAMP.base.x, LAMP.bulb.z - LAMP.base.z);
    const arm = new THREE.CylinderGeometry(0.035, 0.035, reach, 16);
    // shade: the top half of a horizontal cylinder, open underneath
    const shade = new THREE.CylinderGeometry(0.44, 0.44, 1.45, 40, 1, true, 0, Math.PI);
    const cap = new THREE.CircleGeometry(0.44, 32, -Math.PI / 2, Math.PI);
    // (after the group's quarter turn, x ≥ 0 of these halves is the top of the shade)
    const tube = new THREE.CapsuleGeometry(0.07, 0.9, 6, 16);
    return { brass, glass, bulb, base, stem, arm, shade, cap, tube };
  }, []);

  useEffect(
    () => () => {
      Object.values(parts).forEach((p) => (p as { dispose?: () => void }).dispose?.());
    },
    [parts],
  );

  // the spotlight aims at the blotter in front of the deed
  const [aim] = useState(() => {
    const o = new THREE.Object3D();
    o.position.set(0.6, 0, 0.8);
    return o;
  });

  const { base, bulb } = LAMP;
  const headY = bulb.y + 0.18;
  return (
    <group>
      <group position={base}>
        <mesh geometry={parts.base} material={parts.brass} castShadow={shadows} />
        <mesh geometry={parts.stem} material={parts.brass} position={[0, 0.25 + (headY - 0.25) / 2, 0]} castShadow={shadows} />
      </group>
      {/* arm from the stem out over the desk */}
      <mesh
        geometry={parts.arm}
        material={parts.brass}
        position={[(base.x + bulb.x) / 2, headY, (base.z + bulb.z) / 2]}
        rotation={[0, Math.atan2(-(bulb.z - base.z), bulb.x - base.x), Math.PI / 2]}
      />
      {/* shade, turned so its length runs across the camera's view */}
      <group position={[bulb.x, headY, bulb.z]} rotation={[0, 0.35, Math.PI / 2]}>
        <mesh geometry={parts.shade} material={parts.glass} castShadow={shadows} />
        <mesh geometry={parts.cap} material={parts.brass} position={[0, 0.725, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        <mesh geometry={parts.cap} material={parts.brass} position={[0, -0.725, 0]} rotation={[Math.PI / 2, 0, 0]} />
        {/* tucked up inside the shade: from the camera you see its glow, not the tube */}
        <mesh geometry={parts.tube} material={parts.bulb} position={[0.08, 0, 0]} />
      </group>
      <spotLight
        position={bulb.toArray()}
        color="#ffcf8f"
        intensity={95}
        distance={0}
        angle={0.95}
        penumbra={0.75}
        decay={1.6}
        target={aim}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />
      <primitive object={aim} />
      {/* soft glow around the bulb itself */}
      <pointLight position={[bulb.x, bulb.y - 0.05, bulb.z]} color="#ffc98a" intensity={4} distance={4.5} decay={2} />
    </group>
  );
}
