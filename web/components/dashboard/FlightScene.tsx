"use client";

// 3D flight view for the dashboard: the airliner (the aircraft class C-MAPSS models)
// with its studied engine's ring in the R health colour, plus an exhaust smoke trail
// that thickens as the estimate falls. The smoke is an illustrative cue, not data.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { Color, MeshBasicMaterial, Object3D, type InstancedMesh } from "three";
import { Airliner } from "../three/aircraft/Airliner";
import { Turbofan, type PartId } from "../three/Turbofan";
import { Stage } from "../three/Stage";

/** Studied (starboard) engine nozzle in aircraft coordinates. */
const NOZZLE: [number, number, number] = [-1.75, -0.62, -0.42];
const COUNT = 90;
const SKY = new Color("#bcd3e6");
const SMOKE_DARK = new Color("#2b2f33");
const SMOKE_LIGHT = new Color("#8a9097");

export type FlightView = "aircraft" | "engine";

export default function FlightScene({ view, health, smoke, running, onEngineClick, cutaway, exploded, lang }: {
  view: FlightView;
  health: number;
  smoke: number;
  running: boolean;
  onEngineClick?: () => void;
  cutaway: boolean;
  exploded: boolean;
  lang: "en" | "ar";
}) {
  const [hover, setHover] = useState<PartId | null>(null);
  if (view === "engine") {
    // The studied engine on its own, as in the lab: spinning, cut open, HPC in the R health colour.
    return (
      <Stage key="engine" camera={[4.3, 1.5, 6.0]} shadowY={-1.45} frameloop={running ? "always" : "never"}>
        <group rotation={[0, 0, -Math.PI / 2]}>
          <Turbofan health={health} throttle={0.35 + 0.5 * health} cutaway={cutaway} exploded={exploded} highlight={hover} onHover={setHover} showLabels lang={lang} />
        </group>
      </Stage>
    );
  }
  return (
    <Stage key="aircraft" sky camera={[-7.8, 1.5, 6.6]} fov={34} autoRotate={false} minDistance={5} maxDistance={16} frameloop={running ? "always" : "never"}>
      {/* lifted so the studied engine clears the narration bar */}
      <group position={[0, 0.75, 0]}>
        <Airliner health={health} onEngineClick={onEngineClick} />
        <Smoke intensity={smoke} />
      </group>
    </Stage>
  );
}

interface Puff {
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
}

/** Instanced puffs emitted at the nozzle, drifting aft, growing and fading into the sky. */
function Smoke({ intensity }: { intensity: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const state = useMemo(() => ({ puffs: [] as Puff[], carry: 0, dummy: new Object3D(), dark: new Color(), tmp: new Color() }), []);
  const material = useMemo(() => new MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }), []);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, dt) => {
    const m = mesh.current;
    if (m) stepSmoke(m, state, Math.min(dt, 0.05), intensity);
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} material={material} frustumCulled={false}>
      <icosahedronGeometry args={[1, 1]} />
    </instancedMesh>
  );
}

function stepSmoke(m: InstancedMesh, s: { puffs: Puff[]; carry: number; dummy: Object3D; dark: Color; tmp: Color }, dt: number, intensity: number) {
  // Emission grows with degradation; nothing at all while the engine is healthy.
  s.carry += dt * 60 * intensity;
  while (s.carry >= 1 && s.puffs.length < COUNT) {
    s.carry -= 1;
    s.puffs.push({ age: 0, life: 1.6 + Math.random() * 1.2, x: NOZZLE[0] + (Math.random() - 0.5) * 0.08, y: NOZZLE[1] + (Math.random() - 0.5) * 0.08, z: NOZZLE[2], vx: (Math.random() - 0.5) * 0.25, vy: 0.05 + Math.random() * 0.2 });
  }
  if (s.carry > 1) s.carry = 1;
  s.dark.copy(SMOKE_DARK).lerp(SMOKE_LIGHT, 1 - intensity);
  let i = 0;
  s.puffs = s.puffs.filter((p) => (p.age += dt) < p.life);
  for (const p of s.puffs) {
    const k = p.age / p.life;
    s.dummy.position.set(p.x + p.vx * p.age, p.y + p.vy * p.age, p.z - p.age * 3.2);
    s.dummy.scale.setScalar(0.07 + k * 0.55 * (0.6 + intensity));
    s.dummy.updateMatrix();
    m.setMatrixAt(i, s.dummy.matrix);
    m.setColorAt(i, s.tmp.copy(s.dark).lerp(SKY, Math.min(1, k * 1.15)));
    i++;
  }
  m.count = i;
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
}
