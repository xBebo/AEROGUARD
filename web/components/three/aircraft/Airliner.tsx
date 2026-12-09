"use client";

// Twin-engine narrow-body airliner, generic livery. This is the aircraft class whose
// engines match the data: C-MAPSS simulates a large commercial high-bypass turbofan.
// Nose +Z, up +Y, port wing +X. The starboard engine (−X) is the studied one.
import { useLayoutEffect, useMemo, useRef } from "react";
import { Object3D, type InstancedMesh } from "three";
import { airfoil, foilSection, fuselageBand, fuselageGeometry, loft, surfaceNormal, surfacePoint, type Station } from "../loft";
import { Clouds, FlightSway, NavLights, PodEngine, useAircraftMaterials, useDisposeAll, useEngineHover, useHealthRing, type AircraftProps } from "./common";

const STATIONS: Station[] = [
  [3.62, 0.004, 0.004, -0.07],
  [3.56, 0.08, 0.075, -0.07],
  [3.45, 0.17, 0.16, -0.06],
  [3.25, 0.28, 0.28, -0.04],
  [2.95, 0.37, 0.38, -0.015],
  [2.55, 0.425, 0.44, 0],
  [2.0, 0.435, 0.455, 0],
  [-1.4, 0.435, 0.455, 0],
  [-1.9, 0.42, 0.43, 0.03],
  [-2.4, 0.36, 0.35, 0.09],
  [-2.9, 0.27, 0.25, 0.16],
  [-3.3, 0.17, 0.15, 0.22],
  [-3.62, 0.08, 0.075, 0.27],
  [-3.78, 0.006, 0.006, 0.29],
];

const WINDOW_ANGLE = 0.27;
const WINDOW_ZS = Array.from({ length: 30 }, (_, k) => 2.42 - k * 0.158);

export function Airliner({ health, onEngineClick, clouds = true }: AircraftProps) {
  const mats = useAircraftMaterials();
  const geo = useMemo(() => {
    const wingFoil = airfoil(14, 0.12, 0.02);
    const thin = airfoil(12, 0.1, 0.015);
    const sym = airfoil(12, 0.1, 0);
    return {
      fuselage: fuselageGeometry(STATIONS),
      windshield: fuselageBand(STATIONS, 0.32, Math.PI - 0.32, 2.99, 3.11, 1.004),
      cheatPort: fuselageBand(STATIONS, -0.17, -0.07, 3.2, -2.5, 1.003, 4, 80),
      cheatStbd: fuselageBand(STATIONS, Math.PI + 0.07, Math.PI + 0.17, 3.2, -2.5, 1.003, 4, 80),
      belly: fuselageBand(STATIONS, Math.PI + 0.55, Math.PI * 2 - 0.55, 2.7, -2.3, 1.002, 24, 60),
      wing: loft([
        foilSection([0.2, -0.24, 1.08], 2.15, wingFoil),
        foilSection([1.75, -0.17, 0.12], 1.25, wingFoil),
        foilSection([4.35, 0.06, -1.2], 0.48, thin),
        foilSection([4.37, 0.065, -1.22], 0.44, thin, false, 0.15),
      ]),
      winglet: loft([
        foilSection([4.33, 0.05, -1.17], 0.47, sym, true),
        foilSection([4.5, 0.62, -1.62], 0.2, sym, true),
        foilSection([4.505, 0.64, -1.63], 0.18, sym, true, 0.15),
      ]),
      stab: loft([foilSection([0.1, 0.2, -2.78], 0.98, sym), foilSection([1.55, 0.36, -3.44], 0.38, sym), foilSection([1.57, 0.365, -3.46], 0.34, sym, false, 0.15)]),
      fin: loft([foilSection([0, 0.2, -2.15], 1.5, sym, true), foilSection([0, 1.82, -3.2], 0.55, sym, true), foilSection([0, 1.84, -3.21], 0.5, sym, true, 0.15)]),
      pylon: loft([foilSection([0, -0.37, 0.78], 1.05, sym, true, 0.55), foilSection([0, -0.19, 0.36], 1.0, sym, true, 0.55)]),
    };
  }, []);
  useDisposeAll(geo);
  const [hovered, setHovered] = useEngineHover(Boolean(onEngineClick));
  useHealthRing(mats.ring, health, hovered);
  const windows = useWindows(STATIONS, WINDOW_ANGLE, WINDOW_ZS);

  return (
    <group>
      <FlightSway>
        <mesh geometry={geo.fuselage} material={mats.body} castShadow />
        <mesh geometry={geo.belly} material={mats.belly} />
        <mesh geometry={geo.cheatPort} material={mats.accent} />
        <mesh geometry={geo.cheatStbd} material={mats.accent} />
        <mesh geometry={geo.windshield} material={mats.glass} />
        <instancedMesh ref={windows} args={[undefined, undefined, WINDOW_ZS.length * 2]} material={mats.glass}>
          <boxGeometry args={[0.062, 0.088, 0.008]} />
        </instancedMesh>
        <mesh position={[0, -0.25, 0.2]} scale={[0.47, 0.24, 1.75]} material={mats.belly}>
          <sphereGeometry args={[1, 48, 24]} />
        </mesh>
        {[1, -1].map((side) => (
          <group key={side} scale={[side, 1, 1]}>
            <mesh geometry={geo.wing} material={mats.wing} castShadow />
            <mesh geometry={geo.winglet} material={mats.accent} />
            <mesh geometry={geo.stab} material={mats.wing} />
            <mesh geometry={geo.pylon} position={[1.75, 0, 0]} material={mats.wing} />
          </group>
        ))}
        <mesh geometry={geo.fin} material={mats.accent} />
        <PodEngine mats={mats} position={[1.75, -0.62, 0.38]} />
        <PodEngine mats={mats} position={[-1.75, -0.62, 0.38]} studied onHover={setHovered} onClick={onEngineClick} />
        <NavLights span={4.4} tipZ={-1.28} beaconTop={[0, 0.47, -0.2]} beaconBottom={[0, -0.5, 0.6]} />
      </FlightSway>
      {clouds && <Clouds />}
    </group>
  );
}

/** Cabin windows placed on the skin, facing along its normal, on both sides. */
export function useWindows(stations: Station[], angle: number, zs: number[]) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const d = new Object3D();
    let i = 0;
    for (const a of [angle, Math.PI - angle]) {
      for (const z of zs) {
        const p = surfacePoint(stations, z, a, 1.002);
        d.position.copy(p);
        d.lookAt(p.clone().add(surfaceNormal(stations, z, a)));
        d.updateMatrix();
        mesh.setMatrixAt(i++, d.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [stations, angle, zs]);
  return ref;
}
