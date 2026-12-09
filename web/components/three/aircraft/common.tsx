"use client";

// Pieces shared by every procedural aircraft: materials, a podded turbofan with a
// spinning fan and health ring, navigation lights, a gentle flight sway and drifting
// clouds. The "studied" engine's intake ring takes the R-driven health colour.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Color, DoubleSide, MathUtils, MeshStandardMaterial, type Group, type Mesh } from "three";
import { BladeRing, Shell, Spin, healthColor, seeded } from "../parts";

export interface AircraftProps {
  health: number;
  onEngineClick?: () => void;
  clouds?: boolean;
}

export type AircraftMaterials = ReturnType<typeof makeMaterials>;

function makeMaterials(body: string, accent: string) {
  return {
    body: new MeshStandardMaterial({ color: body, roughness: 0.32, metalness: 0.15, side: DoubleSide }),
    belly: new MeshStandardMaterial({ color: "#c3cad2", roughness: 0.4, metalness: 0.25, side: DoubleSide }),
    wing: new MeshStandardMaterial({ color: "#dfe3e8", roughness: 0.38, metalness: 0.3, side: DoubleSide }),
    accent: new MeshStandardMaterial({ color: accent, roughness: 0.35, metalness: 0.25, side: DoubleSide }),
    glass: new MeshStandardMaterial({ color: "#121a22", roughness: 0.08, metalness: 0.7, side: DoubleSide }),
    nacelle: new MeshStandardMaterial({ color: "#eceae5", roughness: 0.3, metalness: 0.3, side: DoubleSide }),
    lip: new MeshStandardMaterial({ color: "#b9bfc6", roughness: 0.25, metalness: 0.8 }),
    core: new MeshStandardMaterial({ color: "#7c838b", roughness: 0.4, metalness: 0.7, side: DoubleSide }),
    dark: new MeshStandardMaterial({ color: "#16191d", roughness: 0.8, side: DoubleSide }),
    fan: new MeshStandardMaterial({ color: "#9aa1a9", roughness: 0.28, metalness: 0.9 }),
    ring: new MeshStandardMaterial({ color: "#6fd8a8", emissive: new Color("#6fd8a8"), emissiveIntensity: 0.8, roughness: 0.4 }),
  };
}

/** Materials for one aircraft, disposed on unmount. */
export function useAircraftMaterials(body = "#f4f3ef", accent = "#245d8a") {
  const mats = useMemo(() => makeMaterials(body, accent), [body, accent]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

/** Disposes a record of geometries on unmount. */
export function useDisposeAll(record: Record<string, { dispose: () => void }>) {
  useEffect(() => () => Object.values(record).forEach((g) => g.dispose()), [record]);
}

/** Hover state for the clickable studied engine, with a pointer cursor. */
export function useEngineHover(clickable: boolean) {
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    document.body.style.cursor = hovered && clickable ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered, clickable]);
  return [hovered, setHovered] as const;
}

/** Keeps the studied engine's ring in the health colour; brighter on hover, pulsing near failure. */
export function useHealthRing(ring: MeshStandardMaterial, health: number, hovered: boolean) {
  const scratch = useMemo(() => new Color(), []);
  useFrame((state, dt) => animateRing(ring, scratch, { t: state.clock.elapsedTime, dt, health, hovered }));
}

function animateRing(ring: MeshStandardMaterial, scratch: Color, { t, dt, health, hovered }: { t: number; dt: number; health: number; hovered: boolean }) {
  healthColor(health, scratch);
  ring.color.lerp(scratch, Math.min(1, dt * 4));
  ring.emissive.copy(ring.color);
  const pulse = health < 0.35 ? 0.4 * (0.5 + 0.5 * Math.sin(t * 3)) : 0;
  ring.emissiveIntensity = MathUtils.damp(ring.emissiveIntensity, (hovered ? 1.6 : 0.8) + pulse, 6, dt);
}

/** Slow bank, pitch and bob, as if cruising in light air. */
export function FlightSway({ children, bank = 0.05 }: { children: ReactNode; bank?: number }) {
  const ref = useRef<Group>(null);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.rotation.z = Math.sin(t * 0.35) * bank;
    g.rotation.x = Math.sin(t * 0.27) * 0.02;
    g.position.y = Math.sin(t * 0.5) * 0.08;
  });
  return <group ref={ref}>{children}</group>;
}

interface PodProps {
  mats: AircraftMaterials;
  position: [number, number, number];
  scale?: number;
  studied?: boolean;
  onHover?: (on: boolean) => void;
  onClick?: () => void;
}

/** Podded high-bypass turbofan, axis along Z (intake forward), origin at the pod centre. */
export function PodEngine({ mats, position, scale = 1, studied = false, onHover, onClick }: PodProps) {
  return (
    <group
      position={position}
      scale={scale}
      onPointerOver={studied ? (e) => (e.stopPropagation(), onHover?.(true)) : undefined}
      onPointerOut={studied ? () => onHover?.(false) : undefined}
      onClick={studied ? (e) => (e.stopPropagation(), onClick?.()) : undefined}
    >
      <group rotation={[Math.PI / 2, 0, 0]}>
        <Shell
          profile={[[0.255, 0.62], [0.285, 0.665], [0.31, 0.6], [0.318, 0.4], [0.305, 0.05], [0.27, -0.22], [0.255, -0.22], [0.262, 0.2], [0.255, 0.5], [0.255, 0.62]]}
          material={mats.nacelle}
          segments={64}
        />
        <Shell profile={[[0.2, -0.1], [0.215, -0.22], [0.19, -0.45], [0.16, -0.56], [0.15, -0.54], [0.18, -0.3], [0.2, -0.1]]} material={mats.core} segments={48} />
        <Shell profile={[[0.12, -0.5], [0.09, -0.63], [0.03, -0.75], [0.0001, -0.77]]} material={mats.core} segments={32} />
        <mesh position={[0, 0.645, 0]} rotation={[Math.PI / 2, 0, 0]} material={studied ? mats.ring : mats.lip}>
          <torusGeometry args={[0.272, 0.02, 12, 64]} />
        </mesh>
        <mesh position={[0, 0.32, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.dark}>
          <circleGeometry args={[0.256, 48]} />
        </mesh>
        <Spin speed={9}>
          <BladeRing count={20} inner={0.06} outer={0.252} y={0.44} chord={0.1} thickness={0.012} pitch={0.95} material={mats.fan} />
          <mesh position={[0, 0.5, 0]} material={mats.dark}>
            <coneGeometry args={[0.065, 0.14, 32]} />
          </mesh>
        </Spin>
      </group>
    </group>
  );
}

/** Small emissive light; blinks briefly once per `period` seconds when a period is given. */
export function NavLight({ position, color, period, offset = 0, size = 0.025 }: { position: [number, number, number]; color: string; period?: number; offset?: number; size?: number }) {
  const ref = useRef<Mesh>(null);
  useFrame((state) => {
    const m = ref.current;
    if (m && period) m.visible = (state.clock.elapsedTime + offset) % period < 0.09;
  });
  return (
    <mesh ref={ref} position={position}>
      <sphereGeometry args={[size, 12, 8]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

/** Standard light set: red port (+X) tip, green starboard tip, white strobes, red beacons. */
export function NavLights({ span, tipZ, tipY = 0.07, beaconTop, beaconBottom }: { span: number; tipZ: number; tipY?: number; beaconTop: [number, number, number]; beaconBottom: [number, number, number] }) {
  return (
    <>
      <NavLight position={[span, tipY, tipZ]} color="#ff3b30" />
      <NavLight position={[-span, tipY, tipZ]} color="#34c759" />
      <NavLight position={[span + 0.02, tipY, tipZ - 0.06]} color="#ffffff" period={1.3} />
      <NavLight position={[-span - 0.02, tipY, tipZ - 0.06]} color="#ffffff" period={1.3} offset={0.1} />
      <NavLight position={beaconTop} color="#ff2d20" period={1.1} offset={0.5} size={0.03} />
      <NavLight position={beaconBottom} color="#ff2d20" period={1.1} offset={1.05} size={0.03} />
    </>
  );
}

/** Puffs of low-poly cloud drifting from front to back below the aircraft. */
export function Clouds({ count = 14, speed = 1.6 }: { count?: number; speed?: number }) {
  const group = useRef<Group>(null);
  const puffs = useMemo(() => {
    const random = seeded(7);
    return Array.from({ length: count }, (_, i) => ({
      x: (random() - 0.5) * 22,
      y: -2.6 - random() * 2.2,
      z: -14 + (i / count) * 28,
      s: 0.6 + random() * 1.1,
      blobs: Array.from({ length: 4 + Math.floor(random() * 3) }, () => [(random() - 0.5) * 1.6, random() * 0.35, (random() - 0.5) * 0.9, 0.45 + random() * 0.4] as const),
    }));
  }, [count]);
  const mat = useMemo(() => new MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, opacity: 0.85, flatShading: true }), []);
  useEffect(() => () => mat.dispose(), [mat]);

  useFrame((_, dt) => {
    group.current?.children.forEach((c) => {
      c.position.z -= dt * speed;
      if (c.position.z < -14) c.position.z += 28;
    });
  });

  return (
    <group ref={group}>
      {puffs.map((p, i) => (
        <group key={i} position={[p.x, p.y, p.z]} scale={p.s}>
          {p.blobs.map(([x, y, z, r], j) => (
            <mesh key={j} position={[x, y, z]} material={mat}>
              <icosahedronGeometry args={[r, 1]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
