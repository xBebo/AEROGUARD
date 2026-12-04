import { useEffect, useReducer, useRef, type CSSProperties } from "react";
import { type Engine, type ScoreRow, type SensorKey } from "@/lib/fleet";
import { EngineIllustration } from "./EngineIllustration";
import { FleetResults } from "./FleetResults";
import { ModelScale } from "./ModelScale";
import { SensorTrace } from "./SensorTrace";

interface State {
  engine: number; // index into engines
  cycle: number; // index into that engine's cycles
  sensor: SensorKey;
  playing: boolean;
  revealed: boolean;
}

type Action =
  | { type: "engine"; index: number }
  | { type: "cycle"; index: number }
  | { type: "toggle" }
  | { type: "tick" }
  | { type: "sensor"; key: SensorKey }
  | { type: "reveal" };

const initial: State = { engine: 0, cycle: 0, sensor: "sensor_3", playing: false, revealed: false };
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Props {
  engines: Engine[];
  test: ScoreRow[];
  cv: ScoreRow[];
}

export function Explorer({ engines, test, cv }: Props) {
  // Every displayed value derives from this single state; the reducer enforces the rules.
  const [state, dispatch] = useReducer((s: State, a: Action): State => {
    const last = engines[s.engine]!.cycles.length - 1;
    switch (a.type) {
      case "engine": {
        const index = Math.min(Math.max(a.index, 0), engines.length - 1);
        return { ...s, engine: index, cycle: 0, playing: false, revealed: false };
      }
      case "cycle": {
        const cycle = Math.min(Math.max(a.index, 0), last);
        // Manual scrubbing pauses playback; leaving the endpoint hides the truth again.
        return { ...s, cycle, playing: false, revealed: s.revealed && cycle === last };
      }
      case "toggle":
        if (s.playing) return { ...s, playing: false };
        return { ...s, playing: true, cycle: s.cycle >= last ? 0 : s.cycle, revealed: false };
      case "tick": {
        if (!s.playing) return s;
        const cycle = Math.min(s.cycle + 1, last);
        return { ...s, cycle, playing: cycle < last };
      }
      case "sensor":
        return { ...s, sensor: a.key };
      case "reveal":
        return s.cycle === last ? { ...s, revealed: true, playing: false } : s;
    }
  }, initial);

  const engine = engines[state.engine]!;
  const record = engine.cycles[state.cycle]!;
  const n = engine.cycles.length;
  const last = n - 1;
  const atEnd = state.cycle === last;
  const fleetRef = useRef<HTMLHeadingElement>(null);

  // One interval at most: it is torn down whenever playback stops or the engine changes.
  const pace = Math.min(150, Math.max(20, Math.round(6000 / n)));
  useEffect(() => {
    if (!state.playing) return;
    const id = window.setInterval(() => dispatch({ type: "tick" }), pace);
    return () => window.clearInterval(id);
  }, [state.playing, state.engine, pace]);

  const toFleet = () => {
    fleetRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    fleetRef.current?.focus({ preventScroll: true });
  };
  const goTo = (index: number) => dispatch({ type: "cycle", index });
  const started = state.playing || state.cycle > 0;
  const playLabel = state.playing ? "Pause" : atEnd ? "Replay" : started ? "Resume" : `Play ${n} cycles`;

  return (
    <>
      <div className="explorer">
        <h1 className="sr-only">AEROGUARD: how much life did a recorded test engine have left?</h1>
        <div className="bench">
          <section className="stage" aria-label="Test engine">
            <div className="nameplate">
              <div className="picker">
                <label htmlFor="engine-select">Test engine</label>
                <div className="picker-row">
                  <button type="button" className="btn btn-icon" onClick={() => dispatch({ type: "engine", index: state.engine - 1 })} disabled={state.engine === 0} aria-label="Previous engine">
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
                  </button>
                  <select id="engine-select" value={state.engine} onChange={(e) => dispatch({ type: "engine", index: Number(e.target.value) })}>
                    {engines.map((e, i) => (
                      <option key={e.id} value={i}>
                        Engine {e.id} · {e.cycles.length} cycles
                      </option>
                    ))}
                  </select>
                  <button type="button" className="btn btn-icon" onClick={() => dispatch({ type: "engine", index: state.engine + 1 })} disabled={state.engine === engines.length - 1} aria-label="Next engine">
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
                  </button>
                </div>
              </div>
              <ul className="facts">
                <li><span className="num">{n}</span> recorded cycles</li>
                <li>Record stops before failure</li>
                <li>Recorded simulation, not live</li>
              </ul>
            </div>
            <EngineIllustration sensor={state.sensor} readings={record.sensors} onSensor={(key) => dispatch({ type: "sensor", key })} />
          </section>

          <section className={`deck${atEnd ? " is-end" : ""}`} aria-label="Replay controls">
            <button
              type="button"
              className={`btn btn-play${atEnd ? "" : " is-primary"}`}
              onClick={() => dispatch({ type: "toggle" })}
              aria-label={state.playing ? "Pause replay" : atEnd ? "Replay from cycle 1" : `${playLabel}, replay`}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                {state.playing ? <path d="M5 3v10M11 3v10" /> : atEnd ? <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v3h3" /> : <path d="M4.5 2.5l9 5.5-9 5.5z" className="fill" />}
              </svg>
              <span>{playLabel}</span>
            </button>
            <output htmlFor="cycle-range" className="deck-cycle" aria-live="off">
              <span className="deck-cycle-label">Cycle</span>
              <span className="num deck-cycle-now">{record.cycle}</span>
              <span className="deck-cycle-of">/ {n}</span>
            </output>
            <input
              id="cycle-range"
              className="deck-range"
              type="range"
              min={1}
              max={n}
              value={record.cycle}
              onChange={(e) => goTo(Number(e.target.value) - 1)}
              aria-label={`Recorded cycle, 1 to ${n}`}
              aria-valuetext={`Cycle ${record.cycle} of ${n}`}
              style={{ "--fill": `${n > 1 ? (state.cycle / last) * 100 : 100}%` } as CSSProperties}
            />
            <div className="deck-steps">
              <button type="button" className="btn btn-icon" onClick={() => goTo(state.cycle - 1)} disabled={state.cycle === 0} aria-label="Previous cycle">
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
              </button>
              <button type="button" className="btn btn-icon" onClick={() => goTo(state.cycle + 1)} disabled={atEnd} aria-label="Next cycle">
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
              </button>
              <button type="button" className="btn btn-end" onClick={() => goTo(last)} disabled={atEnd} aria-label={`Jump to last recorded cycle, ${n}`}>
                <span>End</span>
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 3v10M4 3l6 5-6 5" /></svg>
              </button>
            </div>
          </section>

          <SensorTrace engine={engine} cycleIndex={state.cycle} sensor={state.sensor} />
        </div>

        <ModelScale
          engine={engine}
          cycleIndex={state.cycle}
          revealed={state.revealed}
          onReveal={() => dispatch({ type: "reveal" })}
          onEnd={() => goTo(last)}
          onFleet={toFleet}
        />
      </div>

      <FleetResults engines={engines} test={test} cv={cv} headingRef={fleetRef} />
    </>
  );
}
