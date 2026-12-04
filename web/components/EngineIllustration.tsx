import { SENSORS, type SensorKey } from "@/lib/fleet";

// Original half-section turbofan, drawn for projection: the upper half is cut away to
// show the gas path, the lower half shows the closed nacelle. Geometry is written as
// radius profiles r(x) about the shaft centreline CY.
const X0 = 30;
const W = 1110;
const H = 580;
const CY = 308;
type Profile = readonly (readonly [number, number])[];

const radiusAt = (profile: Profile, x: number) => {
  for (let i = 1; i < profile.length; i++) {
    const [x0, r0] = profile[i - 1]!;
    const [x1, r1] = profile[i]!;
    if (x <= x1) return r0 + ((r1 - r0) * (x - x0)) / (x1 - x0);
  }
  return profile[profile.length - 1]![1];
};
const up = (profile: Profile) => profile.map(([x, r]) => `L${x} ${CY - r}`).join(" ");
const down = (profile: Profile) => profile.map(([x, r]) => `L${x} ${CY + r}`).join(" ");
const start = (path: string) => `M${path.slice(1)}`;
const rev = (profile: Profile) => [...profile].reverse();

const NACELLE_OUTER: Profile = [[66, 204], [96, 216], [150, 223], [270, 226], [520, 214], [772, 184]];
const NACELLE_INNER: Profile = [[66, 190], [120, 186], [205, 190], [340, 188], [520, 182], [772, 174]];
const CORE_COWL: Profile = [[288, 100], [304, 112], [430, 124], [640, 120], [780, 110], [968, 96]];
const CASE: Profile = [[292, 98], [390, 92], [414, 90], [604, 64], [618, 70], [634, 88], [700, 88], [714, 80], [764, 82], [892, 104], [968, 92]];
const HUB: Profile = [[228, 62], [300, 64], [392, 62], [414, 48], [604, 55], [618, 50], [634, 44], [700, 44], [714, 46], [764, 48], [892, 56], [906, 56]];

type Stage = { x: number; w: number; rotor: boolean };
const stages = (from: number, to: number, count: number, w: number): Stage[] =>
  Array.from({ length: count * 2 }, (_, i) => ({ x: from + ((to - from) * i) / (count * 2 - 1), w, rotor: i % 2 === 0 }));
const LPC = stages(314, 384, 3, 8);
const HPC = stages(426, 594, 8, 7);
const HPT = stages(718, 756, 2, 11);
const LPT = stages(774, 884, 4, 11);

const MODULES = [
  { label: "Fan", from: 196, to: 282 },
  { label: "LPC", from: 300, to: 394 },
  { label: "HPC", from: 412, to: 606 },
  { label: "Burner", from: 614, to: 706 },
  { label: "HPT", from: 712, to: 762 },
  { label: "LPT", from: 768, to: 892 },
  { label: "Nozzle", from: 900, to: 1064 },
] as const;

// Gas-path stations named for these sensors in Table 2 of the bundled C-MAPSS paper,
// assuming the data columns follow that table's order (the readme does not confirm it).
const PROBES: Record<SensorKey, { x: number; r: number; tag: number }> = {
  sensor_3: { x: 598, r: 76, tag: 0.385 },
  sensor_11: { x: 612, r: 58, tag: 0.6 },
  sensor_4: { x: 898, r: 82, tag: 0.815 },
};
const TAG_BOTTOM = 72;
const tagLeft = (key: SensorKey) => `${((PROBES[key].tag * 1200 - X0) / W) * 100}%`;

function Blades({ list, hot }: { list: Stage[]; hot?: boolean }) {
  return list.map(({ x, w, rotor }) => {
    const top = CY - radiusAt(CASE, x) + 1.5;
    const bottom = CY - radiusAt(HUB, x) - 1.5;
    return rotor ? (
      <rect key={x} x={x - w / 2} y={top} width={w} height={bottom - top} rx={2} fill={hot ? "url(#eg-turbine)" : "url(#eg-blade)"} stroke={hot ? "#5d2d12" : "#3d4955"} strokeWidth={1} />
    ) : (
      <rect key={x} x={x - 1.6} y={top + 4} width={3.2} height={Math.max(0, bottom - top - 8)} fill={hot ? "#c0703a" : "#7d8a97"} opacity={0.8} />
    );
  });
}

function Defs() {
  return (
    <defs>
      <linearGradient id="eg-cavity" x1="0" y1={CY - 190} x2="0" y2={CY - 60} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#0f1822" />
        <stop offset="0.12" stopColor="#3a4d61" />
        <stop offset="0.6" stopColor="#24364a" />
        <stop offset="1" stopColor="#16222f" />
      </linearGradient>
      <linearGradient id="eg-cut" x1="0" y1={CY - 226} x2="0" y2={CY - 174} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#f4f7fa" />
        <stop offset="0.3" stopColor="#c3ced8" />
        <stop offset="1" stopColor="#5d6a77" />
      </linearGradient>
      <linearGradient id="eg-skin" x1="0" y1={CY} x2="0" y2={CY + 226} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#7d8b99" />
        <stop offset="0.1" stopColor="#c9d3dc" />
        <stop offset="0.2" stopColor="#9aa8b6" />
        <stop offset="0.55" stopColor="#4c5a68" />
        <stop offset="0.88" stopColor="#1b232c" />
        <stop offset="1" stopColor="#3e4b58" />
      </linearGradient>
      <linearGradient id="eg-cowl" x1="0" y1={CY} x2="0" y2={CY + 112} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#6f7d8b" />
        <stop offset="0.16" stopColor="#bfc9d3" />
        <stop offset="0.6" stopColor="#56636f" />
        <stop offset="1" stopColor="#1f2730" />
      </linearGradient>
      <linearGradient id="eg-core-cut" x1="0" y1={CY - 124} x2="0" y2={CY - 64} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#bcc7d1" />
        <stop offset="1" stopColor="#4c5864" />
      </linearGradient>
      <linearGradient id="eg-plug" x1="0" y1={CY} x2="0" y2={CY + 58} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#a7b1bb" />
        <stop offset="1" stopColor="#262f38" />
      </linearGradient>
      <linearGradient id="eg-plug-top" x1="0" y1={CY - 58} x2="0" y2={CY} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#8e99a4" />
        <stop offset="1" stopColor="#2a333c" />
      </linearGradient>
      <linearGradient id="eg-gas" x1="290" y1="0" x2="970" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#14283a" />
        <stop offset="0.45" stopColor="#1a2e40" />
        <stop offset="0.52" stopColor="#4a2414" />
        <stop offset="0.7" stopColor="#3a1c10" />
        <stop offset="1" stopColor="#1d1611" />
      </linearGradient>
      <radialGradient id="eg-flame" cx="668" cy={CY - 66} r="80" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#ffb064" stopOpacity="0.85" />
        <stop offset="0.45" stopColor="#ff7a2e" stopOpacity="0.35" />
        <stop offset="1" stopColor="#ff6a1f" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="eg-rotor" x1="0" y1={CY - 64} x2="0" y2={CY} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#4a5866" />
        <stop offset="1" stopColor="#18212b" />
      </linearGradient>
      <linearGradient id="eg-blade" x1="0" y1={CY - 100} x2="0" y2={CY - 44} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#eef3f7" />
        <stop offset="1" stopColor="#8794a1" />
      </linearGradient>
      <linearGradient id="eg-turbine" x1="0" y1={CY - 104} x2="0" y2={CY - 44} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#ffd2a1" />
        <stop offset="0.5" stopColor="#e08a48" />
        <stop offset="1" stopColor="#8a4520" />
      </linearGradient>
      <linearGradient id="eg-fan" x1="204" y1="0" x2="266" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#f7f9fb" />
        <stop offset="0.45" stopColor="#c2ccd6" />
        <stop offset="1" stopColor="#64717e" />
      </linearGradient>
      <radialGradient id="eg-spinner" cx="196" cy={CY - 42} r="70" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.5" stopColor="#aab5c0" />
        <stop offset="1" stopColor="#3c4651" />
      </radialGradient>
      <linearGradient id="eg-nozzle-shadow" x1="772" y1="0" x2="812" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#05080c" stopOpacity="0.75" />
        <stop offset="1" stopColor="#05080c" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="eg-floor" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#000" stopOpacity="0.55" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

function Exterior() {
  // Lower half: closed nacelle, core cowl and exhaust plug, shaded as cylinders.
  return (
    <g>
      <path d={`M900 ${CY} L900 ${CY + 56} Q990 ${CY + 44} 1064 ${CY} Z`} fill="url(#eg-plug)" stroke="#1a2129" strokeWidth={1} />
      <path d={`M772 ${CY} ${down(CORE_COWL.slice(3))} L968 ${CY + 52} L968 ${CY} Z`} fill="url(#eg-cowl)" stroke="#1a2129" strokeWidth={1} />
      <path d={`M772 ${CY} L772 ${CY + 120} L812 ${CY + 118} L812 ${CY} Z`} fill="url(#eg-nozzle-shadow)" />
      <path
        d={`M50 ${CY} A16 204 0 0 0 66 ${CY + 204} ${down(NACELLE_OUTER.slice(1))} L772 ${CY} Z`}
        fill="url(#eg-skin)"
        stroke="#1a2129"
        strokeWidth={1.25}
      />
      {/* Inlet lip highlight and two panel seams */}
      <path d={`M50 ${CY} A16 204 0 0 0 66 ${CY + 204}`} fill="none" stroke="#e9eff4" strokeOpacity={0.9} strokeWidth={3.5} />
      {[318, 548].map((x) => (
        <g key={x}>
          <line x1={x} x2={x} y1={CY + 2} y2={CY + radiusAt(NACELLE_OUTER, x) - 1} stroke="#2a3540" strokeWidth={1.5} />
          <line x1={x + 2} x2={x + 2} y1={CY + 2} y2={CY + radiusAt(NACELLE_OUTER, x) - 1} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1} />
        </g>
      ))}
      <line x1={772} x2={772} y1={CY} y2={CY + 184} stroke="#e6ecf1" strokeOpacity={0.5} strokeWidth={1.5} />
    </g>
  );
}

function Section() {
  // Upper half, cut on the centre plane.
  return (
    <g>
      <path d={`M70 ${CY} ${up(NACELLE_INNER)} L772 ${CY} Z`} fill="url(#eg-cavity)" />
      {/* Rotor body: spinner, drums, exhaust cone */}
      <path d={`M150 ${CY} Q164 ${CY - 52} 230 ${CY - 62} ${up(HUB)} Q990 ${CY - 44} 1064 ${CY} Z`} fill="url(#eg-rotor)" />
      <path d={`M906 ${CY - 56} Q990 ${CY - 44} 1064 ${CY} L906 ${CY} Z`} fill="url(#eg-plug-top)" />
      {/* Gas path, cool to hot */}
      <path d={`${start(up(CASE))} ${up(rev(HUB))} Z`} fill="url(#eg-gas)" />
      <path d={`M636 ${CY - 52} Q640 ${CY - 84} 672 ${CY - 82} L702 ${CY - 78} L702 ${CY - 50} Q668 ${CY - 46} 636 ${CY - 52} Z`} fill="url(#eg-flame)" stroke="#ffb067" strokeWidth={1.5} />
      <line x1={628} x2={642} y1={CY - 96} y2={CY - 70} stroke="#d9a070" strokeWidth={2} />
      <Blades list={LPC} />
      <Blades list={HPC} />
      <Blades list={HPT} hot />
      <Blades list={LPT} hot />
      {/* Core casing, cut */}
      <path d={`${start(up(CORE_COWL))} ${up(rev(CASE))} Z`} fill="url(#eg-core-cut)" stroke="#e3e9ef" strokeOpacity={0.7} strokeWidth={1.25} strokeLinejoin="round" />
      {/* Shafts: LP from fan to LPT, HP from HPC to HPT */}
      <rect x={232} y={CY - 14} width={668} height={8} fill="#6d7a87" />
      <rect x={420} y={CY - 29} width={332} height={9} fill="#9aa6b2" />
      {/* Outlet guide vane in the bypass duct */}
      <path d={`M332 ${CY - 124} L326 ${CY - 188} L340 ${CY - 188} L344 ${CY - 124} Z`} fill="#5d6a77" />
      {/* Fan: a blade behind for depth, then the sectioned blade */}
      <path d={`M252 ${CY - 64} L250 ${CY - 189} L276 ${CY - 189} L274 ${CY - 64} Z`} fill="#2a3440" />
      <path d={`M244 ${CY - 64} L232 ${CY - 189} L266 ${CY - 189} L270 ${CY - 64} Z`} fill="#46525f" />
      <path d={`M232 ${CY - 64} L202 ${CY - 189} L254 ${CY - 189} L264 ${CY - 64} Z`} fill="url(#eg-fan)" stroke="#2d3842" strokeWidth={1} strokeLinejoin="round" />
      <path d={`M202 ${CY - 189} L232 ${CY - 64}`} stroke="#ffffff" strokeOpacity={0.9} strokeWidth={2} />
      <path d={`M150 ${CY} Q164 ${CY - 52} 230 ${CY - 62} L232 ${CY} Z`} fill="url(#eg-spinner)" />
      {/* Nacelle wall, cut */}
      <path
        d={`${start(up(NACELLE_OUTER))} ${up(rev(NACELLE_INNER))} Q44 ${CY - 197} 66 ${CY - 204} Z`}
        fill="url(#eg-cut)"
        stroke="#ffffff"
        strokeOpacity={0.55}
        strokeWidth={1.25}
        strokeLinejoin="round"
      />
    </g>
  );
}

interface Props {
  sensor: SensorKey;
  readings: Record<SensorKey, number>;
  onSensor: (key: SensorKey) => void;
}

export function EngineIllustration({ sensor, readings, onSensor }: Props) {
  return (
    <figure className="engine-figure">
      <div className="engine-canvas">
        <svg viewBox={`${X0} 0 ${W} ${H}`} role="img" aria-labelledby="engine-svg-title" className="engine-svg">
          <title id="engine-svg-title">
            Illustrative two-spool turbofan, upper half cut away to show the fan, compressors, burner and turbines
          </title>
          <Defs />
          <ellipse cx={560} cy={CY + 232} rx={520} ry={14} fill="url(#eg-floor)" />
          <Exterior />
          <Section />
          <line x1={36} x2={1134} y1={CY} y2={CY} stroke="#9fb0c0" strokeOpacity={0.5} strokeWidth={1} strokeDasharray="24 6 4 6" />
          <g className="eng-stations" aria-hidden="true">
            {MODULES.map(({ label, from, to }) => (
              <g key={label}>
                <path d={`M${from} ${CY + 240} L${from} ${CY + 248} L${to} ${CY + 248} L${to} ${CY + 240}`} />
                <text x={(from + to) / 2} y={CY + 270} textAnchor="middle">{label}</text>
              </g>
            ))}
          </g>
          <g aria-hidden="true">
            {SENSORS.map(({ key }) => {
              const p = PROBES[key];
              const py = CY - p.r;
              const tx = p.tag * 1200;
              const d = `M${tx} ${TAG_BOTTOM} L${tx} ${CY - 178} L${p.x} ${py - 9}`;
              return (
                <g key={key} className={key === sensor ? "probe is-active" : "probe"}>
                  <path d={d} className="probe-halo" />
                  <path d={d} className="probe-lead" />
                  <circle cx={p.x} cy={py} r={9} className="probe-ring" />
                  <circle cx={p.x} cy={py} r={5} className="probe-dot" />
                </g>
              );
            })}
          </g>
        </svg>
        <div className="engine-tags" role="group" aria-label="Sensor shown in the instrument trace">
          {SENSORS.map(({ key, label, short }) => (
            <button
              key={key}
              type="button"
              className="engine-tag"
              style={{ left: tagLeft(key) }}
              aria-pressed={key === sensor}
              aria-label={`${label}, ${readings[key].toFixed(2)} at the selected cycle`}
              onClick={() => onSensor(key)}
            >
              <span className="engine-tag-name">
                <span className="long">{label}</span>
                <span className="short">{short}</span>
              </span>
              <span className="engine-tag-value num">{readings[key].toFixed(2)}</span>
            </button>
          ))}
        </div>
      </div>
      <figcaption>
        Illustrative drawing. Probes sit at the stations named in the C-MAPSS paper’s Table 2 (S3, S11: HPC outlet; S4: LPT outlet), an
        order the dataset readme does not confirm.
      </figcaption>
    </figure>
  );
}
