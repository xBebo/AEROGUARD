"use client";

// Realistic turbofan: "turbofan-engine-cutaway" by alphatris (CC BY 4.0, credited in
// the UI). Its nodes are named by engine module, so it gets the same treatment as the
// procedural engine: R-driven HPC colour, spinning spools, exploded view, hover
// highlight with labels, and a soft entrance once the file has loaded.
import { Html, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { Box3, Color, DoubleSide, MathUtils, Mesh, MeshPhysicalMaterial, Vector3, type Object3D } from "three";
import { healthColor } from "./parts";
import { PARTS, type PartId } from "./Turbofan";

export const REALISTIC_ENGINE = {
  url: "/models/turbofan.glb",
  credit: "“turbofan-engine-cutaway” by alphatris, CC BY 4.0, via Sketchfab",
  href: "https://sketchfab.com/3d-models/turbofan-engine-cutaway-1b33eba0d63644f6b915281dd5c56516",
};

/** Resolves to true/false once we know whether the file is present in public/models. */
export function useFileExists(url: string) {
  const [state, setState] = useState<{ url: string; exists: boolean } | null>(null);
  useEffect(() => {
    let live = true;
    fetch(url, { method: "HEAD" })
      .then((r) => live && setState({ url, exists: r.ok }))
      .catch(() => live && setState({ url, exists: false }));
    return () => {
      live = false;
    };
  }, [url]);
  return state?.url === url ? state.exists : null;
}

interface NodeStyle {
  part: PartId | null;
  color: string;
  /** Exploded-view slot along the axis (negative = forward). */
  slot: number;
  spool?: "low" | "high";
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  emissive?: string;
  shell?: boolean;
}

/** Node names in turbofan-engine-cutaway.glb, verified against the file. The axis is +X, intake first. */
const STYLE: Record<string, NodeStyle> = {
  fan_group: { part: "fan", color: "#d4d9de", slot: -3, spool: "low", roughness: 0.22, metalness: 0.95 },
  ogv: { part: "nacelle", color: "#9aa1a9", slot: -2, roughness: 0.4 },
  lpc: { part: "lpc", color: "#c3c9d0", slot: -1, spool: "low", roughness: 0.28 },
  hpc: { part: "hpc", color: "#6fd8a8", slot: 0, spool: "high", roughness: 0.25, metalness: 0.7 },
  combustor: { part: "combustor", color: "#4a3326", slot: 1, roughness: 0.55, metalness: 0.3, emissive: "#ff7a1a" },
  hpt: { part: "hpt", color: "#c98f57", slot: 2, spool: "high", roughness: 0.3 },
  lpt: { part: "lpt", color: "#b39572", slot: 3, spool: "low", roughness: 0.34 },
  aft: { part: "nozzle", color: "#5d636a", slot: 4, roughness: 0.35 },
  shafts: { part: null, color: "#7d848c", slot: 0, roughness: 0.4 },
  ducts: { part: "nacelle", color: "#a2a9b1", slot: 0, roughness: 0.45, metalness: 0.5, shell: true },
  casing: { part: "nacelle", color: "#eeebe5", slot: 0, roughness: 0.32, metalness: 0.12, clearcoat: 0.7, shell: true },
};

interface Prepared {
  model: Object3D;
  offset: [number, number, number];
  scale: number;
  slotSize: number;
  nodes: { object: Object3D; style: NodeStyle; material: MeshPhysicalMaterial; home: number }[];
  centres: Partial<Record<PartId, [number, number, number]>>;
  combustor: [number, number, number];
}

/** Clone the cached glTF, give every module its own material and record its geometry. */
function prepare(scene: Object3D, size: number): Prepared {
  const model = scene.clone(true);
  const box = new Box3().setFromObject(model);
  const centre = box.getCenter(new Vector3());
  const dims = box.getSize(new Vector3());
  const longest = Math.max(dims.x, dims.y, dims.z) || 1;
  const nodes: Prepared["nodes"] = [];
  const centres: Prepared["centres"] = {};
  let combustor: [number, number, number] = [centre.x, centre.y, centre.z];

  model.traverse((o) => {
    const style = STYLE[o.name.toLowerCase()];
    if (!style) return;
    const material = new MeshPhysicalMaterial({
      color: style.color,
      roughness: style.roughness ?? 0.32,
      metalness: style.metalness ?? 0.85,
      clearcoat: style.clearcoat ?? 0,
      clearcoatRoughness: 0.25,
      envMapIntensity: 1.25,
      side: DoubleSide,
      transparent: Boolean(style.shell),
      emissive: new Color(style.emissive ?? "#ffffff"),
      emissiveIntensity: style.emissive ? 1.4 : 0,
    });
    o.traverse((child) => {
      if (child instanceof Mesh) {
        child.material = material;
        child.castShadow = true;
      }
    });
    nodes.push({ object: o, style, material, home: o.position.x });
    const c = new Box3().setFromObject(o).getCenter(new Vector3());
    if (style.part && style.part !== "nacelle" && !centres[style.part]) centres[style.part] = [c.x, c.y, c.z];
    if (o.name.toLowerCase() === "casing") centres.nacelle = [c.x, centre.y, centre.z + dims.z * 0.45];
    if (style.part === "combustor") combustor = [c.x, c.y, c.z];
  });

  return { model, offset: [-centre.x, -centre.y, -centre.z], scale: size / longest, slotSize: longest * 0.055, nodes, centres, combustor };
}

interface Props {
  health: number;
  throttle?: number;
  exploded?: boolean;
  showCasing?: boolean;
  highlight?: PartId | null;
  onHover?: (id: PartId | null) => void;
  showLabels?: boolean;
  lang?: "en" | "ar";
}

export function RealisticEngine({ health, throttle = 0.6, exploded = false, showCasing = true, highlight = null, onHover, showLabels = true, lang = "en" }: Props) {
  const { scene } = useGLTF(REALISTIC_ENGINE.url);
  const prepared = useMemo(() => prepare(scene, 3.3), [scene]);
  useEffect(() => () => prepared.nodes.forEach((n) => n.material.dispose()), [prepared]);
  const scratch = useMemo(() => ({ health: new Color(), white: new Color("#ffffff"), intro: { value: 0 } }), []);

  useFrame((state, dt) => {
    animateRealistic(prepared, scratch, { t: state.clock.elapsedTime, dt, health, throttle, exploded, showCasing, highlight });
  });

  const partOf = (o: Object3D | null): PartId | null => {
    for (let x = o; x; x = x.parent) {
      const s = STYLE[x.name.toLowerCase()];
      if (s) return s.part;
    }
    return null;
  };

  return (
    // The file's cut side faces −Y; turn it about the engine axis to face the camera.
    <group rotation={[-Math.PI / 2, 0, 0]} scale={0.92}>
      <group scale={prepared.scale}>
        <group position={prepared.offset}>
          <primitive
            object={prepared.model}
            onPointerOver={(e: { stopPropagation: () => void; object: Object3D }) => {
              e.stopPropagation();
              onHover?.(partOf(e.object));
            }}
            onPointerOut={() => onHover?.(null)}
          />
          <pointLight position={prepared.combustor} color="#ff8a3a" intensity={2 + throttle * 2} distance={prepared.slotSize * 12} decay={0.8} />
          {showLabels && highlight && prepared.centres[highlight] && (
            <Html position={labelPosition(prepared, highlight, exploded)} zIndexRange={[20, 0]} className="part-tag">
              <span>{(() => {
                const p = PARTS.find((x) => x.id === highlight)!;
                return lang === "ar" ? p.nameAr : p.name;
              })()}</span>
            </Html>
          )}
        </group>
      </group>
    </group>
  );
}

function labelPosition(p: Prepared, id: PartId, exploded: boolean): [number, number, number] {
  const [x, y, z] = p.centres[id]!;
  const slot = Object.values(STYLE).find((s) => s.part === id)?.slot ?? 0;
  return [x + (exploded ? slot * p.slotSize : 0), y, z];
}

/** Per-frame animation; three.js objects are mutated imperatively, as R3F intends. */
function animateRealistic(
  p: Prepared,
  s: { health: Color; white: Color; intro: { value: number } },
  { t, dt, health, throttle, exploded, showCasing, highlight }: { t: number; dt: number; health: number; throttle: number; exploded: boolean; showCasing: boolean; highlight: PartId | null },
) {
  // Soft entrance: ease the whole engine from 92% to full size.
  s.intro.value = Math.min(1, s.intro.value + dt * 0.9);
  const root = p.model.parent?.parent?.parent;
  if (root) root.scale.setScalar(0.92 + 0.08 * (1 - (1 - s.intro.value) ** 3));

  healthColor(health, s.health);
  const pulse = health < 0.35 ? (0.5 + 0.5 * Math.sin(t * 3)) * (0.35 - health) * 1.8 : 0;
  const low = (2.5 + throttle * 8) * dt;
  const high = (4 + throttle * 12) * dt;

  for (const n of p.nodes) {
    const { object, style, material } = n;
    if (style.spool === "low") object.rotation.x += low;
    if (style.spool === "high") object.rotation.x -= high;
    object.position.x = MathUtils.damp(object.position.x, n.home + (exploded ? style.slot * p.slotSize : 0), 3.2, dt);

    if (style.shell) {
      const target = !showCasing ? 0 : exploded ? 0.12 : 1;
      material.opacity = MathUtils.damp(material.opacity, target, 4, dt);
      material.depthWrite = material.opacity > 0.9;
      object.visible = material.opacity > 0.01;
    }

    const lit = style.part !== null && style.part === highlight;
    if (style.part === "hpc") {
      material.color.lerp(s.health, Math.min(1, dt * 4));
      material.emissive.copy(material.color);
      material.emissiveIntensity = MathUtils.damp(material.emissiveIntensity, pulse + (lit ? 0.35 : 0), 8, dt);
    } else if (style.part === "combustor") {
      material.emissiveIntensity = 1.2 + throttle * 0.8 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.05 + (lit ? 0.6 : 0);
    } else {
      material.emissive.copy(s.white);
      material.emissiveIntensity = MathUtils.damp(material.emissiveIntensity, lit ? 0.22 : 0, 8, dt);
    }
  }
}
