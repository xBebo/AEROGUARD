import { useEffect, useReducer, useRef } from "react";
import { describeClosest, endpointOutcome, type Engine, type ScoreRow, type SensorKey } from "@/lib/fleet";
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
  const last = engine.cycles.length - 1;
  const atEnd = state.cycle === last;
  const fleetRef = useRef<HTMLHeadingElement>(null);

  // One interval at most: it is torn down whenever playback stops or the engine changes.
  const pace = Math.min(150, Math.max(20, Math.round(6000 / engine.cycles.length)));
  useEffect(() => {
    if (!state.playing) return;
    const id = window.setInterval(() => dispatch({ type: "tick" }), pace);
    return () => window.clearInterval(id);
  }, [state.playing, state.engine, pace]);

  const outcomeHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (state.revealed) outcomeHeading.current?.focus();
  }, [state.revealed]);
  const outcome = state.revealed && atEnd ? endpointOutcome(engine) : null;
  const toFleet = () => {
    fleetRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
    fleetRef.current?.focus({ preventScroll: true });
  };
  const goTo = (index: number) => dispatch({ type: "cycle", index });

  return <>
    <section className="lab" aria-label="Engine life explorer">
      <div className="exhibit">
        <div className="exhibit-copy">
          <span className="kicker"><i /> NASA C-MAPSS / FD001</span>
          {outcome ? <div className="actual-heading" aria-live="polite">
            <p>Actual remaining life</p>
            <h1 ref={outcomeHeading} tabIndex={-1} aria-label={`Actual remaining life: ${outcome.actual} cycles`}>{outcome.actual}<small>cycles</small></h1>
            <strong>{describeClosest(outcome)}.</strong>
            <p>At cycle {record.cycle}, the closest estimate was {Math.abs(outcome.errors[outcome.closest[0]!]).toFixed(1)} cycles from the official outcome.</p>
          </div> : <>
            <h1>Engine life<br/><em>explorer.</em></h1>
            <p className="standfirst">How many cycles does a turbofan have left? Replay its sensor record, then reveal the answer.</p>
          </>}
          <div className="engine-picker"><label htmlFor="engine-select">Test engine</label>
            <select id="engine-select" value={state.engine} onChange={e => dispatch({ type: "engine", index: Number(e.target.value) })}>
              {engines.map((item, i) => <option key={item.id} value={i}>Engine {String(item.id).padStart(3,"0")} · {item.cycles.length} cycles</option>)}
            </select>
          </div>
        </div>
        <EngineIllustration sensor={state.sensor} readings={record.sensors} onSensor={key => dispatch({type:"sensor",key})}/>
      </div>
      <section className="replay-rail" aria-label="Replay controls">
        <button className="replay-main" onClick={() => dispatch({type:"toggle"})} aria-label={state.playing ? "Pause replay" : "Play replay"}>
          <span aria-hidden="true">{state.playing ? "Ⅱ" : "▶"}</span>{state.playing ? "Pause" : atEnd ? "Replay" : "Play record"}
        </button>
        <div className="cycle-control">
          <label htmlFor="cycle-range">Operating cycle <strong>{record.cycle} / {engine.cycles.length}</strong></label>
          <input id="cycle-range" type="range" min={1} max={engine.cycles.length} value={record.cycle} onChange={e => goTo(Number(e.target.value)-1)}/>
        </div>
        <div className="step-controls">
          <button aria-label="Previous cycle" disabled={!state.cycle} onClick={() => goTo(state.cycle-1)}>‹</button>
          <button aria-label="Next cycle" disabled={atEnd} onClick={() => goTo(state.cycle+1)}>›</button>
        </div>
        {outcome ? <button className="endpoint-action" onClick={toFleet}>Fleet results ↘</button> :
          <button className="endpoint-action" onClick={() => atEnd ? dispatch({type:"reveal"}) : goTo(last)}>
            {atEnd ? "Reveal actual RUL" : "Jump to endpoint"} <span aria-hidden="true">→</span>
          </button>}
      </section>
    </section>
    <div className="readings">
      <section className="instrument" aria-label="Selected sensor trace">
        <div className="panel-head"><h2>Sensor history</h2></div>
        <SensorTrace engine={engine} cycleIndex={state.cycle} sensor={state.sensor}/>
      </section>
      <ModelScale engine={engine} cycleIndex={state.cycle} revealed={state.revealed} onReveal={() => dispatch({type:"reveal"})} onFleet={toFleet}/>
    </div>
    <FleetResults engines={engines} test={test} cv={cv} headingRef={fleetRef}/>
  </>;
}
