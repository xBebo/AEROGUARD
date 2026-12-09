"use client";

// Generic twin-engine fighter (original design, not a specific aircraft): blended
// fuselage, cropped delta wing, canted twin fins, bubble canopy, side intakes and two
// afterburning nozzles. Display only: fighters use low-bypass afterburning turbofans,
// which C-MAPSS does not simulate. The starboard nozzle ring shows the R health colour.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, type Group } from "three";
import { airfoil, foilSection, fuselageBand, fuselageGeometry, loft, type Station } from "../loft";
import { Shell } from "../parts";
import { Clouds, FlightSway, NavLight, useAircraftMaterials, useDisposeAll, useEngineHover, useHealthRing, type AircraftProps } from "./common";

const STATIONS: Station[] = [
  [3.5, 0.004, 0.004, -0.02],
  [3.35, 0.07, 0.06, -0.02],
  [3.0, 0.16, 0.14, -0.01],
  [2.5, 0.26, 0.23, 0],
  [2.0, 0.32, 0.3, 0.02],
  [1.4, 0.42, 0.3, 0],
  [0.6, 0.58, 0.28, -0.02],
  [-0.6, 0.6, 0.27, -0.02],
  [-1.8, 0.56, 0.25, 0],
  [-2.5, 0.5, 0.22, 0],
  [-2.75, 0.47, 0.2, 0],
  [-2.8, 0.3, 0.12, 0],
  [-2.82, 0.004, 0.004, 0],
];
const NOZZLE_X = 0.24;

export function FighterJet({ health, onEngineClick, clouds = true }: AircraftProps) {
  const mats = useAircraftMaterials("#8b939b", "#5f676f");
  const extra = useMemo(
    () => ({
      canopy: new MeshPhysicalMaterial({ color: "#c9a54a", metalness: 0.9, roughness: 0.08, transparent: true, opacity: 0.88, clearcoat: 1 }),
      wing: mats.body.clone(),
    }),
    [mats],
  );
  useEffect(() => () => Object.values(extra).forEach((m) => m.dispose()), [extra]);
  const geo = useMemo(() => {
    const thin = airfoil(12, 0.05, 0);
    return {
      fuselage: fuselageGeometry(STATIONS),
      // darker spine panel and radome
      spine: fuselageBand(STATIONS, 0.9, Math.PI - 0.9, 1.6, -2.6, 1.003, 16, 60),
      radome: fuselageBand(STATIONS, 0, Math.PI * 2, 3.5, 2.9, 1.002, 48, 16),
      wing: loft([
        foilSection([0.35, -0.04, 1.4], 3.5, thin),
        foilSection([1.1, -0.05, 0.55], 2.55, thin),
        foilSection([2.75, -0.03, -1.55], 0.55, thin),
        foilSection([2.77, -0.03, -1.57], 0.5, thin, false, 0.2),
      ]),
      stab: loft([foilSection([0.4, -0.03, -1.85], 1.05, thin), foilSection([1.6, -0.04, -2.55], 0.45, thin), foilSection([1.62, -0.04, -2.57], 0.4, thin, false, 0.2)]),
      fin: loft([foilSection([0, 0, -1.25], 1.55, thin, true), foilSection([0, 1.15, -2.35], 0.6, thin, true), foilSection([0, 1.17, -2.36], 0.55, thin, true, 0.2)]),
    };
  }, []);
  useDisposeAll(geo);
  const [hovered, setHovered] = useEngineHover(Boolean(onEngineClick));
  useHealthRing(mats.ring, health, hovered);

  const nozzle = (side: 1 | -1) => {
    const studied = side === -1;
    return (
      <group
        key={side}
        position={[side * NOZZLE_X, -0.01, -2.82]}
        onPointerOver={studied ? (e) => (e.stopPropagation(), setHovered(true)) : undefined}
        onPointerOut={studied ? () => setHovered(false) : undefined}
        onClick={studied ? (e) => (e.stopPropagation(), onEngineClick?.()) : undefined}
      >
        <group rotation={[Math.PI / 2, 0, 0]}>
          <Shell profile={[[0.22, 0.25], [0.225, 0.0], [0.19, -0.28], [0.17, -0.3], [0.18, 0.0], [0.2, 0.25]]} material={mats.core} segments={40} />
          <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.dark}>
            <circleGeometry args={[0.19, 32]} />
          </mesh>
          <mesh position={[0, -0.29, 0]} rotation={[Math.PI / 2, 0, 0]} material={studied ? mats.ring : mats.lip}>
            <torusGeometry args={[0.18, 0.016, 10, 48]} />
          </mesh>
        </group>
        <Afterburner position={[0, 0, -0.3]} seed={side} />
      </group>
    );
  };

  return (
    <group>
      <FlightSway bank={0.09}>
        <mesh geometry={geo.fuselage} material={mats.body} castShadow />
        <mesh geometry={geo.spine} material={mats.accent} />
        <mesh geometry={geo.radome} material={mats.accent} />
        {/* bubble canopy */}
        <mesh position={[0, 0.25, 1.95]} scale={[0.19, 0.16, 0.7]} material={extra.canopy}>
          <sphereGeometry args={[1, 40, 20]} />
        </mesh>
        {[1, -1].map((side) => (
          <group key={side} scale={[side, 1, 1]}>
            <mesh geometry={geo.wing} material={extra.wing} castShadow />
            <mesh geometry={geo.stab} material={extra.wing} />
            {/* fins canted outward */}
            <group position={[0.38, 0.18, 0]} rotation={[0, 0, -0.32]}>
              <mesh geometry={geo.fin} material={mats.accent} />
            </group>
            {/* side intake */}
            <mesh position={[0.52, -0.06, 0.75]} material={mats.body}>
              <boxGeometry args={[0.24, 0.32, 1.0]} />
            </mesh>
            <mesh position={[0.52, -0.06, 1.255]} material={mats.dark}>
              <boxGeometry args={[0.2, 0.27, 0.02]} />
            </mesh>
          </group>
        ))}
        {nozzle(1)}
        {nozzle(-1)}
        <NavLight position={[2.78, -0.03, -1.6]} color="#ff3b30" />
        <NavLight position={[-2.78, -0.03, -1.6]} color="#34c759" />
        <NavLight position={[0, 0.05, -0.6]} color="#ffffff" period={1.6} size={0.02} />
      </FlightSway>
      {clouds && <Clouds speed={3.2} />}
    </group>
  );
}

/** Two nested additive cones that flicker: hot blue core inside an orange plume. */
function Afterburner({ position, seed }: { position: [number, number, number]; seed: number }) {
  const outer = useRef<Group>(null);
  const inner = useRef<Group>(null);
  const flame = useMemo(
    () => ({
      outer: new MeshBasicMaterial({ color: "#ff8a3a", transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }),
      inner: new MeshBasicMaterial({ color: "#a9d8ff", transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }),
    }),
    [],
  );
  useEffect(() => () => Object.values(flame).forEach((m) => m.dispose()), [flame]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const f = 1 + Math.sin(t * 31 + seed * 7) * 0.07 + Math.sin(t * 17 + seed) * 0.05;
    if (outer.current) outer.current.scale.set(1, f, 1);
    if (inner.current) inner.current.scale.set(1, 0.96 + (f - 1) * 1.6, 1);
  });
  // Cones point +Y by default; turn them to point backwards (−Z), base at the nozzle.
  return (
    <group position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <group ref={outer}>
        <mesh position={[0, 0.45, 0]} material={flame.outer}>
          <coneGeometry args={[0.16, 0.9, 24, 1, true]} />
        </mesh>
      </group>
      <group ref={inner}>
        <mesh position={[0, 0.28, 0]} material={flame.inner}>
          <coneGeometry args={[0.1, 0.56, 24, 1, true]} />
        </mesh>
      </group>
    </group>
  );
}
