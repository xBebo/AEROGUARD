import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { SENSORS, type CycleRecord, type SensorKey } from "@/lib/fleet";

interface Props {
  sensor: SensorKey;
  readings: CycleRecord["sensors"];
  onSensor: (key: SensorKey) => void;
}

const stations = {
  sensor_3: {x:45, y:45}, sensor_11: {x:60, y:61}, sensor_4: {x:81, y:46},
};
const limit = (n: number) => Math.max(0, Math.min(100, n));

export function EngineIllustration({ sensor, readings, onSensor }: Props) {
  const [magnified, setMagnified] = useState(false);
  const [point, setPoint] = useState(stations[sensor]);
  const selectSensor = (key: SensorKey) => {
    onSensor(key);
    setPoint(stations[key]);
  };
  const pointAt = (event: PointerEvent<HTMLDivElement>) => {
    if (!magnified) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    setPoint({x: limit(100 * (event.clientX - bounds.left) / bounds.width),
              y: limit(100 * (event.clientY - bounds.top) / bounds.height)});
  };
  const pan = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!magnified || event.target !== event.currentTarget) return;
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-4,0], ArrowRight: [4,0], ArrowUp: [0,-4], ArrowDown: [0,4],
    };
    const step = steps[event.key];
    if (step) {
      event.preventDefault();
      setPoint(p => ({x:limit(p.x + step[0]), y:limit(p.y + step[1])}));
    }
  };
  return (
    <figure className="plate">
      <div className={`plate-visual${magnified ? " magnified" : ""}`}
        tabIndex={magnified ? 0 : undefined} role="group" aria-label="Turbofan detail view"
        onPointerMove={pointAt} onPointerDown={pointAt} onKeyDown={pan}
        style={{"--origin": `${point.x}% ${point.y}%`} as CSSProperties}>
        <Image src="/turbofan.webp" alt="Illustrative cutaway of a turbofan with exposed fan and compressor stages" width={1752} height={897} priority unoptimized />
        {!magnified && SENSORS.map((s) => (
          <button key={s.key} type="button" className={`probe probe-${s.key}`} aria-label={`Inspect ${s.label}`}
            aria-pressed={sensor === s.key} onClick={() => selectSensor(s.key)}>
            {s.short}
          </button>
        ))}
      </div>
      <figcaption>
        <span>{magnified ? "Move across the image or focus it and use arrow keys" : "Illustrative sensor positions"}</span>
        <button className="magnify" aria-pressed={magnified} onClick={() => {
          setPoint(stations[sensor]);
          setMagnified(active => !active);
        }}>{magnified ? "−  Full engine" : "+  Inspect detail"}</button>
      </figcaption>
      <div className="sensor-strip" aria-label="Sensor readings">
        {SENSORS.map((s) => (
          <button key={s.key} type="button" aria-pressed={sensor === s.key} onClick={() => selectSensor(s.key)}>
            <span>{s.label}</span><strong>{readings[s.key].toFixed(2)}</strong>
          </button>
        ))}
      </div>
    </figure>
  );
}
