"use client";

// Business jet: slim fuselage, swept low wing with winglets, T-tail, and two small
// turbofans mounted on the rear fuselage. Display only: its engines are smaller than
// the commercial turbofan C-MAPSS simulates.
import { useMemo } from "react";
import { airfoil, foilSection, fuselageBand, fuselageGeometry, loft, type Station } from "../loft";
import { useWindows } from "./Airliner";
import { Clouds, FlightSway, NavLights, PodEngine, useAircraftMaterials, useDisposeAll, useEngineHover, useHealthRing, type AircraftProps } from "./common";

const STATIONS: Station[] = [
  [3.05, 0.004, 0.004, -0.05],
  [3.0, 0.06, 0.055, -0.05],
  [2.85, 0.14, 0.13, -0.04],
  [2.6, 0.22, 0.22, -0.02],
  [2.25, 0.29, 0.3, 0],
  [1.8, 0.31, 0.33, 0],
  [-0.9, 0.31, 0.33, 0],
  [-1.5, 0.29, 0.3, 0.03],
  [-2.1, 0.22, 0.22, 0.09],
  [-2.6, 0.14, 0.13, 0.15],
  [-2.95, 0.06, 0.05, 0.2],
  [-3.05, 0.004, 0.004, 0.21],
];
const WINDOW_ZS = Array.from({ length: 8 }, (_, k) => 1.55 - k * 0.3);

export function BusinessJet({ health, onEngineClick, clouds = true }: AircraftProps) {
  const mats = useAircraftMaterials("#f6f5f2", "#8a6d3b");
  const geo = useMemo(() => {
    const wingFoil = airfoil(14, 0.12, 0.02);
    const sym = airfoil(12, 0.1, 0);
    return {
      fuselage: fuselageGeometry(STATIONS),
      windshield: fuselageBand(STATIONS, 0.3, Math.PI - 0.3, 2.42, 2.56, 1.004),
      cheatPort: fuselageBand(STATIONS, -0.2, -0.1, 2.75, -2.0, 1.003, 4, 70),
      cheatStbd: fuselageBand(STATIONS, Math.PI + 0.1, Math.PI + 0.2, 2.75, -2.0, 1.003, 4, 70),
      wing: loft([
        foilSection([0.15, -0.18, 0.75], 1.45, wingFoil),
        foilSection([2.65, -0.02, -0.55], 0.45, wingFoil),
        foilSection([2.67, -0.015, -0.57], 0.41, wingFoil, false, 0.15),
      ]),
      winglet: loft([foilSection([2.63, -0.03, -0.52], 0.45, sym, true), foilSection([2.76, 0.42, -0.9], 0.2, sym, true), foilSection([2.765, 0.44, -0.91], 0.18, sym, true, 0.15)]),
      fin: loft([foilSection([0, 0.2, -1.55], 1.25, sym, true), foilSection([0, 1.15, -2.45], 0.65, sym, true), foilSection([0, 1.17, -2.46], 0.6, sym, true, 0.15)]),
      stab: loft([foilSection([0, 1.15, -2.3], 0.62, sym), foilSection([1.05, 1.2, -2.65], 0.3, sym), foilSection([1.07, 1.2, -2.67], 0.27, sym, false, 0.15)]),
    };
  }, []);
  useDisposeAll(geo);
  const [hovered, setHovered] = useEngineHover(Boolean(onEngineClick));
  useHealthRing(mats.ring, health, hovered);
  const windows = useWindows(STATIONS, 0.22, WINDOW_ZS);

  return (
    <group>
      <FlightSway bank={0.06}>
        <mesh geometry={geo.fuselage} material={mats.body} castShadow />
        <mesh geometry={geo.cheatPort} material={mats.accent} />
        <mesh geometry={geo.cheatStbd} material={mats.accent} />
        <mesh geometry={geo.windshield} material={mats.glass} />
        <instancedMesh ref={windows} args={[undefined, undefined, WINDOW_ZS.length * 2]} material={mats.glass}>
          <boxGeometry args={[0.1, 0.11, 0.008]} />
        </instancedMesh>
        <mesh position={[0, -0.2, 0.15]} scale={[0.33, 0.16, 1.1]} material={mats.belly}>
          <sphereGeometry args={[1, 40, 20]} />
        </mesh>
        {[1, -1].map((side) => (
          <group key={side} scale={[side, 1, 1]}>
            <mesh geometry={geo.wing} material={mats.wing} castShadow />
            <mesh geometry={geo.winglet} material={mats.accent} />
            <mesh geometry={geo.stab} material={mats.wing} />
            {/* stub pylon from the rear fuselage to the engine */}
            <mesh position={[0.38, 0.17, -1.52]} material={mats.wing}>
              <boxGeometry args={[0.3, 0.05, 0.45]} />
            </mesh>
          </group>
        ))}
        <mesh geometry={geo.fin} material={mats.accent} />
        <PodEngine mats={mats} position={[0.6, 0.18, -1.45]} scale={0.62} />
        <PodEngine mats={mats} position={[-0.6, 0.18, -1.45]} scale={0.62} studied onHover={setHovered} onClick={onEngineClick} />
        <NavLights span={2.78} tipZ={-0.62} tipY={0.0} beaconTop={[0, 1.2, -2.5]} beaconBottom={[0, -0.34, 0.3]} />
      </FlightSway>
      {clouds && <Clouds speed={2} />}
    </group>
  );
}
