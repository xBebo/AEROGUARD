"use client";

// Flying-wing stealth bomber in the style of the B-2: no fuselage or tail, a straight
// swept leading edge, a sawtooth trailing edge, a raised cockpit hump, and four engines
// buried in the wing with intakes on top and flat exhaust slots. Display only: these
// buried non-afterburning turbofans are not the engine C-MAPSS simulates. The starboard
// exhaust strip shows the R health colour.
import { useMemo } from "react";
import { MeshStandardMaterial, DoubleSide } from "three";
import { useEffect } from "react";
import { airfoil, foilSection, loft } from "../loft";
import { Clouds, FlightSway, NavLight, useAircraftMaterials, useDisposeAll, useEngineHover, useHealthRing, type AircraftProps } from "./common";

/** Spanwise sections: [x, leading-edge z, trailing-edge z, thickness scale]. */
const SECTIONS: [number, number, number, number][] = [
  [0, 1.75, -1.3, 1],
  [0.75, 1.26, -0.6, 0.8],
  [1.6, 0.71, -1.08, 0.62],
  [2.6, 0.06, -1.28, 0.45],
  [4.15, -0.95, -1.42, 0.3],
  [4.2, -0.98, -1.4, 0.12],
];
const ENGINE_X = [0.55, 1.05];

export function StealthBomber({ health, onEngineClick, clouds = true }: AircraftProps) {
  const mats = useAircraftMaterials("#3d4248", "#2b2f34");
  const skin = useMemo(() => new MeshStandardMaterial({ color: "#41464d", roughness: 0.55, metalness: 0.2, side: DoubleSide }), []);
  useEffect(() => () => skin.dispose(), [skin]);
  const geo = useMemo(() => {
    const foil = airfoil(16, 0.11, 0.015);
    return {
      wing: loft(SECTIONS.map(([x, le, te, t]) => foilSection([x, 0.02 * x, le], le - te, foil, false, t))),
    };
  }, []);
  useDisposeAll(geo);
  const [hovered, setHovered] = useEngineHover(Boolean(onEngineClick));
  useHealthRing(mats.ring, health, hovered);

  return (
    <group>
      <FlightSway bank={0.04}>
        {[1, -1].map((side) => (
          <group key={side} scale={[side, 1, 1]}>
            <mesh geometry={geo.wing} material={skin} castShadow />
            {ENGINE_X.map((x, i) => (
              <group key={x}>
                {/* engine hump with a dark intake on top */}
                <mesh position={[x, 0.1, 0.25 - i * 0.12]} scale={[0.24, 0.1, 0.85]} material={skin}>
                  <sphereGeometry args={[1, 32, 16]} />
                </mesh>
                <mesh position={[x, 0.17, 0.72 - i * 0.12]} rotation={[-0.35, 0, 0]} material={mats.dark}>
                  <boxGeometry args={[0.3, 0.05, 0.12]} />
                </mesh>
              </group>
            ))}
            {/* flat exhaust trough shared by both engines on this side */}
            <mesh position={[0.8, 0.075, -0.62]} rotation={[-0.08, 0, 0]} material={mats.dark}>
              <boxGeometry args={[0.72, 0.02, 0.32]} />
            </mesh>
          </group>
        ))}
        {/* exhaust glow strips; the starboard one (−X) is the studied engine */}
        <mesh position={[0.8, 0.09, -0.74]} material={mats.lip}>
          <boxGeometry args={[0.66, 0.012, 0.04]} />
        </mesh>
        <mesh
          position={[-0.8, 0.09, -0.74]}
          material={mats.ring}
          onPointerOver={(e) => (e.stopPropagation(), setHovered(true))}
          onPointerOut={() => setHovered(false)}
          onClick={(e) => (e.stopPropagation(), onEngineClick?.())}
        >
          <boxGeometry args={[0.66, 0.03, 0.08]} />
        </mesh>
        {/* raised centre body and cockpit */}
        <mesh position={[0, 0.08, 0.35]} scale={[0.5, 0.2, 1.35]} material={skin}>
          <sphereGeometry args={[1, 40, 20]} />
        </mesh>
        {[0.1, -0.1].map((x) => (
          <mesh key={x} position={[x, 0.245, 1.12]} rotation={[-0.75, x * 2.5, 0]} material={mats.glass}>
            <boxGeometry args={[0.16, 0.09, 0.01]} />
          </mesh>
        ))}
        <NavLight position={[4.18, 0.08, -1.0]} color="#ff3b30" size={0.02} />
        <NavLight position={[-4.18, 0.08, -1.0]} color="#34c759" size={0.02} />
      </FlightSway>
      {clouds && <Clouds speed={1.8} />}
    </group>
  );
}
