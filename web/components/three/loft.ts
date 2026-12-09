// Geometry helpers for smooth procedural aircraft surfaces: lofting rings of points
// into a mesh, NACA-style airfoils for wings and tails, and an elliptical fuselage
// whose centreline can droop at the nose and sweep up at the tail.
import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";

/** Joins consecutive sections (same point count) into one indexed mesh with smooth normals. */
export function loft(sections: Vector3[][], closedRing = true): BufferGeometry {
  const n = sections[0]?.length ?? 0;
  const positions: number[] = [];
  for (const section of sections) for (const p of section) positions.push(p.x, p.y, p.z);
  const index: number[] = [];
  const segments = closedRing ? n : n - 1;
  for (let i = 0; i < sections.length - 1; i++) {
    for (let j = 0; j < segments; j++) {
      const a = i * n + j;
      const b = i * n + ((j + 1) % n);
      const c = (i + 1) * n + j;
      const d = (i + 1) * n + ((j + 1) % n);
      index.push(a, c, b, b, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** NACA 4-digit half-thickness at chord fraction x, for 12% thickness. */
const naca12 = (x: number) => 0.6 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);

/** Closed airfoil outline as [chord fraction 0..1, thickness/chord] pairs, cosine-spaced. */
export function airfoil(n = 14, thickness = 0.12, camber = 0.02): [number, number][] {
  const k = thickness / 0.12;
  const pts: [number, number][] = [];
  const x = (i: number) => (1 - Math.cos((Math.PI * i) / n)) / 2;
  for (let i = n; i >= 0; i--) pts.push([x(i), naca12(x(i)) * k + camber * Math.sin(Math.PI * x(i))]);
  for (let i = 1; i < n; i++) pts.push([x(i), -naca12(x(i)) * k + camber * Math.sin(Math.PI * x(i))]);
  return pts;
}

/**
 * Places an airfoil with its leading edge at `le`, chord running towards -Z.
 * Horizontal surfaces get thickness along Y; vertical ones (fin, pylon) along X.
 */
export function foilSection(le: [number, number, number], chord: number, foil: [number, number][], vertical = false, tScale = 1): Vector3[] {
  const [lx, ly, lz] = le;
  return foil.map(([x, t]) =>
    vertical ? new Vector3(lx + t * chord * tScale, ly, lz - x * chord) : new Vector3(lx, ly + t * chord * tScale, lz - x * chord),
  );
}

/** Fuselage station: [z, half-width, half-height, centreline height]. Ordered nose (high z) to tail. */
export type Station = [number, number, number, number];

export function stationAt(stations: Station[], z: number): { rx: number; ry: number; yc: number } {
  for (let i = 0; i < stations.length - 1; i++) {
    const [z0, rx0, ry0, yc0] = stations[i]!;
    const [z1, rx1, ry1, yc1] = stations[i + 1]!;
    if (z <= z0 && z >= z1) {
      const f = z0 === z1 ? 0 : (z0 - z) / (z0 - z1);
      return { rx: rx0 + (rx1 - rx0) * f, ry: ry0 + (ry1 - ry0) * f, yc: yc0 + (yc1 - yc0) * f };
    }
  }
  const [, rx, ry, yc] = z > stations[0]![0] ? stations[0]! : stations[stations.length - 1]!;
  return { rx, ry, yc };
}

/** Point on the fuselage surface at length z and angle a (0 = +X, π/2 = top). */
export function surfacePoint(stations: Station[], z: number, a: number, scale = 1): Vector3 {
  const { rx, ry, yc } = stationAt(stations, z);
  return new Vector3(Math.cos(a) * rx * scale, yc + Math.sin(a) * ry * scale, z);
}

/** Outward surface normal at (z, a), ignoring the small lengthwise slope. */
export function surfaceNormal(stations: Station[], z: number, a: number): Vector3 {
  const { rx, ry } = stationAt(stations, z);
  return new Vector3(Math.cos(a) / rx, Math.sin(a) / ry, 0).normalize();
}

/** Full fuselage skin, resampled every `step` along the length so the shape stays smooth. */
export function fuselageGeometry(stations: Station[], ring = 64, step = 0.08): BufferGeometry {
  const zNose = stations[0]![0];
  const zTail = stations[stations.length - 1]![0];
  const sections: Vector3[][] = [];
  const count = Math.ceil((zNose - zTail) / step);
  for (let k = 0; k <= count; k++) {
    const z = zNose - ((zNose - zTail) * k) / count;
    sections.push(Array.from({ length: ring }, (_, j) => surfacePoint(stations, z, (j / ring) * Math.PI * 2)));
  }
  return loft(sections);
}

/** A painted band on the skin (windshield, cheatline, belly) between two angles and two lengths. */
export function fuselageBand(stations: Station[], a1: number, a2: number, z1: number, z2: number, scale = 1.004, arcPoints = 28, steps = 48): BufferGeometry {
  const sections: Vector3[][] = [];
  for (let k = 0; k <= steps; k++) {
    const z = z1 + ((z2 - z1) * k) / steps;
    sections.push(Array.from({ length: arcPoints + 1 }, (_, j) => surfacePoint(stations, z, a1 + ((a2 - a1) * j) / arcPoints, scale)));
  }
  return loft(sections, false);
}
