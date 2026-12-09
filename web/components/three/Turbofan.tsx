"use client";

// Procedural high-bypass turbofan (cutaway). Built along local +Y (intake at the top),
// then laid along world X by the parent group. Parts can spin, explode apart along
// the axis and highlight on hover. The HPC — the component that degrades in FD001 —
// takes its colour from `health`, which the dashboard derives from R's RUL estimate.
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  MathUtils,
  MeshStandardMaterial,
  type Group,
  type Points,
} from "three";
import { BladeRing, Shell, Spin, healthColor, seeded } from "./parts";

export type PartId = "fan" | "lpc" | "hpc" | "combustor" | "hpt" | "lpt" | "nozzle" | "nacelle";

export const PARTS: { id: PartId; name: string; nameAr: string; note: string }[] = [
  { id: "fan", name: "Fan", nameAr: "المروحة", note: "Moves most of the air around the core (bypass)." },
  { id: "lpc", name: "Low-pressure compressor", nameAr: "ضاغط الضغط المنخفض", note: "First squeeze of the core air." },
  { id: "hpc", name: "High-pressure compressor", nameAr: "ضاغط الضغط العالي", note: "FD001 fault: HPC degradation. Colour follows R's RUL estimate." },
  { id: "combustor", name: "Combustor", nameAr: "غرفة الاحتراق", note: "Fuel burns here; sensor 3 tracks the HPC outlet temperature feeding it." },
  { id: "hpt", name: "High-pressure turbine", nameAr: "توربين الضغط العالي", note: "Drives the HPC on the high-speed shaft." },
  { id: "lpt", name: "Low-pressure turbine", nameAr: "توربين الضغط المنخفض", note: "Drives the fan and LPC; sensor 4 is its outlet temperature." },
  { id: "nozzle", name: "Exhaust", nameAr: "العادم", note: "Hot core flow leaves through the nozzle." },
  { id: "nacelle", name: "Nacelle & casings", nameAr: "الغلاف الخارجي", note: "Cut away so the inside is visible." },
];

/** Axial offset of each part in the exploded view. */
const EXPLODE: Record<PartId, number> = { fan: 1.1, lpc: 0.55, hpc: 0, combustor: -0.45, hpt: -0.8, lpt: -1.2, nozzle: -1.7, nacelle: 0 };
const LABEL_Y: Record<PartId, number> = { fan: 1.55, lpc: 1.0, hpc: 0.2, combustor: -0.45, hpt: -0.78, lpt: -1.28, nozzle: -2.0, nacelle: 1.2 };

interface Props {
  health: number;
  /** 0..1 spool speed. */
  throttle?: number;
  exploded?: boolean;
  cutaway?: boolean;
  highlight?: PartId | null;
  onHover?: (id: PartId | null) => void;
  showLabels?: boolean;
  /** Short label language for hover tags. */
  lang?: "en" | "ar";
}

function metal(color: string, roughness = 0.35, metalness = 0.85) {
  return new MeshStandardMaterial({ color, roughness, metalness, emissive: new Color("#ffffff"), emissiveIntensity: 0 });
}

export function Turbofan({ health, throttle = 0.6, exploded = false, cutaway = true, highlight = null, onHover, showLabels = true, lang = "en" }: Props) {
  const mats = useMemo(
    () => ({
      fan: metal("#c9ced4", 0.3),
      spinner: metal("#2a2e33", 0.25, 0.6),
      lpc: metal("#b8bec6"),
      hpc: metal("#6fd8a8", 0.3, 0.6),
      drum: metal("#7d848c", 0.45),
      combustor: new MeshStandardMaterial({ color: "#3a2a20", emissive: new Color("#ff7a1a"), emissiveIntensity: 1.6, roughness: 0.6 }),
      hpt: metal("#c7925e", 0.35),
      lpt: metal("#a8916f", 0.4),
      nozzle: metal("#5b6067", 0.4),
      nacelle: new MeshStandardMaterial({ color: "#e9e6e0", roughness: 0.45, metalness: 0.15, side: DoubleSide, transparent: true, opacity: 1 }),
      cowl: new MeshStandardMaterial({ color: "#8d949c", roughness: 0.5, metalness: 0.5, side: DoubleSide, transparent: true, opacity: 1 }),
      vane: metal("#9aa1a9", 0.5),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  const root = useRef<Group>(null);
  const healthTarget = useMemo(() => new Color(), []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    animateMaterials(mats, healthTarget, { t, dt, health, throttle, exploded, highlight });
    // A barely-visible shudder near failure.
    const g = root.current;
    if (g) {
      const shake = health < 0.15 ? (0.15 - health) * 0.012 : 0;
      g.position.x = Math.sin(t * 47) * shake;
      g.position.z = Math.cos(t * 53) * shake;
    }
  });

  const arc = cutaway ? Math.PI * 1.45 : Math.PI * 2;
  const low = 2.5 + throttle * 9;
  const high = -(4 + throttle * 14);
  const partProps = { exploded, onHover };

  const label = (id: PartId): ReactNode =>
    showLabels && highlight === id ? (
      <Html position={[id === "nacelle" ? 1.3 : 0.9, LABEL_Y[id], 0]} center={false} zIndexRange={[20, 0]} className="part-tag">
        {(() => {
          const p = PARTS.find((x) => x.id === id)!;
          return <span>{lang === "ar" ? p.nameAr : p.name}</span>;
        })()}
      </Html>
    ) : null;

  return (
    <group ref={root}>
      {/* Fan + spinner (low-pressure spool) */}
      <Part id="fan" {...partProps}>
        <Spin speed={low}>
          <BladeRing count={22} inner={0.22} outer={1.02} y={1.55} chord={0.3} thickness={0.03} pitch={0.95} material={mats.fan} />
          <Shell profile={[[0.0001, 2.08], [0.1, 2.01], [0.2, 1.84], [0.26, 1.6], [0.27, 1.4]]} material={mats.spinner} />
        </Spin>
        {label("fan")}
      </Part>

      {/* Booster / LPC */}
      <Part id="lpc" {...partProps}>
        <Spin speed={low}>
          {[1.18, 1.04, 0.9].map((y, i) => (
            <BladeRing key={y} count={30} inner={0.22} outer={0.56 - i * 0.02} y={y} chord={0.07} pitch={0.6} material={mats.lpc} />
          ))}
          <mesh position={[0, 1.04, 0]} material={mats.drum}>
            <cylinderGeometry args={[0.22, 0.22, 0.4, 48]} />
          </mesh>
        </Spin>
        {label("lpc")}
      </Part>

      {/* HPC: the degrading component */}
      <Part id="hpc" {...partProps}>
        <Spin speed={high}>
          {Array.from({ length: 7 }, (_, i) => {
            const y = 0.68 - i * 0.15;
            return <BladeRing key={i} count={36} inner={0.2 + i * 0.008} outer={0.5 - i * 0.022} y={y} chord={0.06} pitch={0.5} material={mats.hpc} />;
          })}
          <mesh position={[0, 0.22, 0]} material={mats.drum}>
            <cylinderGeometry args={[0.24, 0.2, 1.05, 48]} />
          </mesh>
        </Spin>
        {label("hpc")}
      </Part>

      {/* Combustor */}
      <Part id="combustor" {...partProps}>
        <mesh position={[0, -0.45, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.combustor}>
          <torusGeometry args={[0.33, 0.085, 24, 72]} />
        </mesh>
        <pointLight position={[0, -0.45, 0]} color="#ff8a3a" intensity={2.2 + throttle * 1.5} distance={2.2} decay={2} />
        {label("combustor")}
      </Part>

      {/* HPT */}
      <Part id="hpt" {...partProps}>
        <Spin speed={high}>
          {[-0.72, -0.84].map((y) => (
            <BladeRing key={y} count={42} inner={0.24} outer={0.44} y={y} chord={0.07} pitch={-0.7} material={mats.hpt} />
          ))}
        </Spin>
        {label("hpt")}
      </Part>

      {/* LPT */}
      <Part id="lpt" {...partProps}>
        <Spin speed={low}>
          {Array.from({ length: 4 }, (_, i) => (
            <BladeRing key={i} count={46} inner={0.26} outer={0.5 + i * 0.03} y={-1.05 - i * 0.15} chord={0.07} pitch={-0.65} material={mats.lpt} />
          ))}
          <mesh position={[0, -1.27, 0]} material={mats.drum}>
            <cylinderGeometry args={[0.26, 0.26, 0.55, 48]} />
          </mesh>
        </Spin>
        {label("lpt")}
      </Part>

      {/* Exhaust plug */}
      <Part id="nozzle" {...partProps}>
        <Shell profile={[[0.27, -1.52], [0.24, -1.8], [0.15, -2.15], [0.05, -2.38], [0.0001, -2.42]]} material={mats.nozzle} />
        {label("nozzle")}
      </Part>

      {/* Nacelle, core cowl and guide vanes (static, cut away) */}
      <Part id="nacelle" {...partProps}>
        <Shell
          arc={arc}
          material={mats.nacelle}
          profile={[
            [1.04, 1.95], [1.1, 2.03], [1.17, 2.0], [1.22, 1.82], [1.24, 1.3], [1.2, 0.5], [1.12, -0.2], [1.02, -0.72],
            [0.99, -0.68], [1.04, 0.0], [1.07, 0.9], [1.07, 1.5], [1.04, 1.95],
          ]}
        />
        <Shell
          arc={arc}
          material={mats.cowl}
          profile={[
            [0.58, 1.3], [0.66, 1.18], [0.69, 0.6], [0.66, -0.2], [0.6, -0.9], [0.52, -1.5], [0.46, -1.9],
            [0.44, -1.86], [0.5, -1.3], [0.56, -0.6], [0.58, 0.4], [0.58, 1.3],
          ]}
        />
        <BladeRing count={36} inner={0.68} outer={1.06} y={1.15} chord={0.16} thickness={0.012} pitch={0.15} material={mats.vane} />
        {label("nacelle")}
      </Part>

      <Airflow throttle={throttle} />
    </group>
  );
}

/** Soft particles drifting through the bypass duct and out of the core. */
function Airflow({ throttle, count = 520 }: { throttle: number; count?: number }) {
  const ref = useRef<Points>(null);
  const { geometry, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const random = seeded(3);
    const seeds = Array.from({ length: count }, (_, i) => {
      const core = i % 5 === 0; // every fifth particle is hot core exhaust
      return { core, angle: random() * Math.PI * 2, radius: core ? 0.08 + random() * 0.3 : 0.74 + random() * 0.26, y: random() };
    });
    const cool = new Color("#9fd4ff");
    const hot = new Color("#ffb067");
    seeds.forEach((s, i) => (s.core ? hot : cool).toArray(colors, i * 3));
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("color", new BufferAttribute(colors, 3));
    return { geometry, seeds };
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, dt) => {
    const attr = geometry.getAttribute("position") as BufferAttribute;
    const speed = (0.18 + throttle * 0.5) * dt;
    seeds.forEach((s, i) => {
      s.y = (s.y + speed) % 1;
      // Bypass: from intake (2.1) to nacelle exit (-0.9). Core exhaust: -1.6 to -3.2.
      const y = s.core ? -1.6 - s.y * 1.6 : 2.1 - s.y * 3.0;
      const r = s.core ? s.radius * (1 - s.y * 0.4) + 0.12 : s.radius;
      attr.setXYZ(i, Math.cos(s.angle) * r, y, Math.sin(s.angle) * r);
    });
    attr.needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial size={0.025} vertexColors transparent opacity={0.55} depthWrite={false} blending={AdditiveBlending} sizeAttenuation />
    </points>
  );
}

/** One hoverable engine module that eases to its exploded-view offset. */
function Part({ id, exploded, onHover, children }: { id: PartId; exploded: boolean; onHover?: (id: PartId | null) => void; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => {
    const g = ref.current;
    if (g) g.position.y = MathUtils.damp(g.position.y, exploded ? EXPLODE[id] : 0, 3.2, dt);
  });
  return (
    <group
      ref={ref}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover?.(id);
      }}
      onPointerOut={() => onHover?.(null)}
    >
      {children}
    </group>
  );
}

type Mats = Record<"fan" | "lpc" | "hpc" | "hpt" | "lpt" | "nozzle" | "combustor" | "nacelle" | "cowl", MeshStandardMaterial>;

/** Per-frame material animation (three.js objects are mutated imperatively, as R3F intends). */
function animateMaterials(
  mats: Mats,
  scratch: Color,
  { t, dt, health, throttle, exploded, highlight }: { t: number; dt: number; health: number; throttle: number; exploded: boolean; highlight: PartId | null },
) {
  for (const [m, shown] of [[mats.nacelle, 0.06], [mats.cowl, 0.1]] as const) {
    m.opacity = MathUtils.damp(m.opacity, exploded ? shown : 1, 4, dt);
    m.depthWrite = m.opacity > 0.9;
  }
  // HPC health colour, with a slow warning pulse when degraded.
  healthColor(health, scratch);
  mats.hpc.color.lerp(scratch, Math.min(1, dt * 4));
  mats.hpc.emissive.copy(mats.hpc.color);
  const pulse = health < 0.35 ? (0.5 + 0.5 * Math.sin(t * 3)) * (0.35 - health) * 1.8 : 0;
  // Combustor flame flicker.
  mats.combustor.emissiveIntensity = 1.3 + throttle * 0.8 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.05;
  // Hover highlight lifts the emissive glow of the hovered part.
  for (const id of ["fan", "lpc", "hpt", "lpt", "nozzle", "hpc"] as const) {
    const base = id === "hpc" ? pulse : 0;
    const m = mats[id];
    m.emissiveIntensity = MathUtils.damp(m.emissiveIntensity, highlight === id ? base + 0.28 : base, 8, dt);
  }
}
