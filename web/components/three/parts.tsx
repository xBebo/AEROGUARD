"use client";

// Shared 3D building blocks. Everything is generated from three.js primitives:
// no downloaded meshes, textures or HDRs, so the scene works offline.
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { Color, DoubleSide, InstancedMesh, LatheGeometry, Object3D, Vector2, type Group, type Material } from "three";

export const HEALTH_GOOD = new Color("#6fd8a8");
export const HEALTH_WARN = new Color("#f5a524");
export const HEALTH_BAD = new Color("#ff5a4f");

/** 1 = healthy, 0 = at failure. Green → amber → red. */
export function healthColor(health: number, target = new Color()): Color {
  const h = Math.min(Math.max(health, 0), 1);
  return h > 0.5 ? target.copy(HEALTH_WARN).lerp(HEALTH_GOOD, (h - 0.5) * 2) : target.copy(HEALTH_BAD).lerp(HEALTH_WARN, h * 2);
}

/** RUL in cycles → 0..1 health. 150+ cycles reads as fully healthy. */
export const rulToHealth = (rul: number) => Math.min(Math.max(rul / 150, 0), 1);

interface BladeRingProps {
  count: number;
  inner: number;
  outer: number;
  /** Axial position along the engine (Y in local space). */
  y?: number;
  chord?: number;
  thickness?: number;
  pitch?: number;
  material: Material;
}

/** One rotor or stator stage: `count` twisted blades around the Y axis, drawn as a single instanced mesh. */
export function BladeRing({ count, inner, outer, y = 0, chord = 0.08, thickness = 0.012, pitch = 0.55, material }: BladeRingProps) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new Object3D();
    const length = outer - inner;
    const mid = inner + length / 2;
    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2;
      dummy.position.set(Math.cos(theta) * mid, 0, Math.sin(theta) * mid);
      // Face outward (local X radial), then twist about the radial axis.
      dummy.rotation.set(pitch, -theta, 0, "YXZ");
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [count, inner, outer, pitch]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} position={[0, y, 0]} material={material} castShadow>
      <boxGeometry args={[outer - inner, chord, thickness]} />
    </instancedMesh>
  );
}

interface ShellProps {
  /** Profile as [radius, y] pairs, from front (+y) to back. */
  profile: [number, number][];
  /** Visible arc in radians; less than 2π gives a cutaway. */
  arc?: number;
  material: Material;
  segments?: number;
}

/** A surface of revolution (nacelle, casing, spinner, nozzle) around the Y axis. */
export function Shell({ profile, arc = Math.PI * 2, material, segments = 96 }: ShellProps) {
  const geometry = useMemo(() => {
    const points = profile.map(([r, y]) => new Vector2(r, y));
    // Lathe angle 0 points along +Z (towards the camera), so centre the gap there.
    const start = (Math.PI * 2 - arc) / 2;
    return new LatheGeometry(points, segments, start, arc);
  }, [profile, arc, segments]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={material} castShadow receiveShadow />;
}

export { DoubleSide };

/** Deterministic PRNG (mulberry32) so procedural scenes render the same every time. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rotates its children about the engine axis at `speed` rad/s. */
export function Spin({ speed, children }: { speed: number; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => {
    const g = ref.current;
    if (g) g.rotation.y += speed * dt;
  });
  return <group ref={ref}>{children}</group>;
}

