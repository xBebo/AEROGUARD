"use client";

// Four-engine cargo transport: wide fuselage with an upswept rear (loading ramp),
// high wing with slight anhedral, T-tail and landing-gear sponsons. Display only:
// C-MAPSS models a single large commercial turbofan, not this installation.
import { useMemo } from "react";
import { airfoil, foilSection, fuselageBand, fuselageGeometry, loft, type Station } from "../loft";
import { useWindows } from "./Airliner";
import { Clouds, FlightSway, NavLights, PodEngine, useAircraftMaterials, useDisposeAll, useEngineHover, useHealthRing, type AircraftProps } from "./common";

const STATIONS: Station[] = [
  [3.7, 0.004, 0.004, -0.1],
  [3.62, 0.12, 0.11, -0.1],
  [3.45, 0.28, 0.26, -0.08],
  [3.15, 0.44, 0.44, -0.04],
  [2.7, 0.54, 0.56, 0],
  [2.2, 0.56, 0.6, 0],
  [-1.2, 0.56, 0.6, 0],
  [-1.8, 0.52, 0.52, 0.08],
  [-2.4, 0.42, 0.38, 0.22],
  [-2.9, 0.3, 0.24, 0.36],
  [-3.3, 0.18, 0.13, 0.45],
  [-3.55, 0.05, 0.04, 0.5],
  [-3.6, 0.004, 0.004, 0.5],
];
const WINDOW_ZS = [2.35, 2.15, 1.95];

/** Pod centres under the wing: [x, y, z]. Inner pods sit further forward. */
const PODS: [number, number, number][] = [
  [1.6, 0.06, 0.86],
  [3.1, -0.02, 0.37],
];

export function CargoJet({ health, onEngineClick, clouds = true }: AircraftProps) {
  const mats = useAircraftMaterials("#d9dde1", "#3c4a57");
  const geo = useMemo(() => {
    const wingFoil = airfoil(14, 0.13, 0.025);
    const sym = airfoil(12, 0.1, 0);
    return {
      fuselage: fuselageGeometry(STATIONS),
      windshield: fuselageBand(STATIONS, 0.35, Math.PI - 0.35, 3.12, 3.28, 1.004),
      wing: loft([
        foilSection([0.2, 0.5, 1.05], 1.7, wingFoil),
        foilSection([2.2, 0.45, 0.35], 1.15, wingFoil),
        foilSection([4.8, 0.26, -0.45], 0.55, wingFoil),
        foilSection([4.82, 0.258, -0.47], 0.5, wingFoil, false, 0.15),
      ]),
      fin: loft([foilSection([0, 0.55, -2.25], 1.55, sym, true), foilSection([0, 2.1, -3.05], 0.8, sym, true), foilSection([0, 2.12, -3.06], 0.75, sym, true, 0.15)]),
      stab: loft([foilSection([0, 2.1, -2.9], 0.8, sym), foilSection([1.7, 2.08, -3.35], 0.38, sym), foilSection([1.72, 2.08, -3.37], 0.34, sym, false, 0.15)]),
    };
  }, []);
  useDisposeAll(geo);
  const [hovered, setHovered] = useEngineHover(Boolean(onEngineClick));
  useHealthRing(mats.ring, health, hovered);
  const windows = useWindows(STATIONS, 0.3, WINDOW_ZS);

  return (
    <group>
      <FlightSway bank={0.035}>
        <mesh geometry={geo.fuselage} material={mats.body} castShadow />
        <mesh geometry={geo.windshield} material={mats.glass} />
        <instancedMesh ref={windows} args={[undefined, undefined, WINDOW_ZS.length * 2]} material={mats.glass}>
          <boxGeometry args={[0.08, 0.09, 0.008]} />
        </instancedMesh>
        {/* wing root fairing on top of the fuselage */}
        <mesh position={[0, 0.5, 0.3]} scale={[0.36, 0.17, 1.3]} material={mats.body}>
          <sphereGeometry args={[1, 40, 20]} />
        </mesh>
        {[1, -1].map((side) => (
          <group key={side} scale={[side, 1, 1]}>
            <mesh geometry={geo.wing} material={mats.wing} castShadow />
            <mesh geometry={geo.stab} material={mats.wing} />
            {/* landing-gear sponson */}
            <mesh position={[0.5, -0.42, 0.1]} scale={[0.2, 0.2, 1.25]} material={mats.belly}>
              <sphereGeometry args={[1, 32, 16]} />
            </mesh>
            {PODS.map(([x, y, z]) => (
              <mesh key={x} position={[x, y + 0.3, z - 0.18]} material={mats.wing}>
                <boxGeometry args={[0.05, 0.22, 0.6]} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh geometry={geo.fin} material={mats.accent} />
        {PODS.flatMap(([x, y, z]) => [
          <PodEngine key={`p${x}`} mats={mats} position={[x, y, z]} scale={0.85} />,
          // The inner starboard engine is the studied one.
          <PodEngine key={`s${x}`} mats={mats} position={[-x, y, z]} scale={0.85} studied={x === PODS[0]![0]} onHover={setHovered} onClick={onEngineClick} />,
        ])}
        <NavLights span={4.88} tipZ={-0.72} tipY={0.27} beaconTop={[0, 0.66, -0.6]} beaconBottom={[0, -0.62, 0.3]} />
      </FlightSway>
      {clouds && <Clouds speed={1.3} />}
    </group>
  );
}
