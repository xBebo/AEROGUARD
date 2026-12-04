import { useEffect, useMemo, useRef } from "react";
import {
  MODELS, cycles1, describeError, endpointOutcome, modelLabel, sensorVerdict, signedCycles, type Engine, type Outcome,
} from "@/lib/fleet";

interface Props {
  engine: Engine;
  cycleIndex: number;
  revealed: boolean;
  onReveal: () => void;
  onEnd: () => void;
  onFleet: () => void;
}

function Verdict({ engine, outcome, cycle }: { engine: Engine; outcome: Outcome; cycle: number }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // The reveal button is replaced by this verdict: move focus here and keep it in view.
    ref.current?.focus({ preventScroll: true });
    ref.current?.closest(".verdict")?.scrollIntoView({ block: "nearest" });
  }, []);

  const errors = outcome.closest.map((k) => outcome.errors[k]);
  const first = errors[0]!;
  const sameError = errors.every((e) => e === first);
  const tie = outcome.closest.length > 1;
  const single = tie ? null : outcome.closest[0]!;
  const allZero = MODELS.every((m) => engine.cycles[engine.cycles.length - 1]!.predictions[m.key] === 0);

  return (
    <div className={`verdict${single ? ` model-${single}` : " is-tie"}`}>
      <h2 className="verdict-actual" ref={ref} tabIndex={-1}>
        <span className="kicker">Actual remaining life</span>
        <span className="verdict-number num">{outcome.actual}</span>
        <span className="verdict-unit">cycles after cycle {cycle}</span>
      </h2>
      <div className="verdict-closest">
        <p className="kicker">{tie ? (outcome.closest.length === MODELS.length ? "Three-way tie" : "Two-way tie") : "Closest estimate"}</p>
        <p className="verdict-model">
          {outcome.closest.map((k) => (
            <span key={k} className={`verdict-name model-${k}`}>
              <span className={`mark mark-${k}`} aria-hidden="true" />
              {modelLabel(k)}
            </span>
          ))}
        </p>
        <p className="verdict-error">
          <span className="num">{sameError ? signedCycles(first) : `±${cycles1(Math.abs(first))}`}</span>
          <span className="verdict-error-unit">cycles</span>
        </p>
        <p className="verdict-words">
          {sameError ? describeError(first) : `${cycles1(Math.abs(first))} cycles off, in opposite directions`}
          {allZero && ". Every model was bounded at zero"}
        </p>
      </div>
    </div>
  );
}

export function ModelScale({ engine, cycleIndex, revealed, onReveal, onEnd, onFleet }: Props) {
  const record = engine.cycles[cycleIndex]!;
  const n = engine.cycles.length;
  const atEnd = cycleIndex === n - 1;
  // Truth exists only at the official endpoint; never derived for earlier cycles.
  const outcome = atEnd && revealed ? endpointOutcome(engine) : null;

  // One scale per engine so the dots move during replay instead of the axis.
  const { max, ticks } = useMemo(() => {
    const top = Math.max(engine.actualRul, ...engine.cycles.flatMap((c) => MODELS.map((m) => c.predictions[m.key])));
    const step = top <= 100 ? 25 : 50;
    const max = Math.max(step * 2, Math.ceil(top / step) * step);
    return { max, ticks: Array.from({ length: max / step + 1 }, (_, i) => i * step) };
  }, [engine]);
  const pct = (v: number) => `${(v / max) * 100}%`;
  const verdict = outcome ? sensorVerdict(outcome) : null;

  return (
    <section className={`board${outcome ? " is-revealed" : ""}`} aria-labelledby={outcome ? undefined : "board-title"} aria-label={outcome ? `Engine ${engine.id} result` : undefined}>
      {outcome ? (
        <Verdict key={`verdict-${engine.id}`} engine={engine} outcome={outcome} cycle={record.cycle} />
      ) : (
        <header className="board-head">
          <p className="kicker">Remaining-life estimates · Engine {engine.id}</p>
          <h2 id="board-title">How many cycles did Engine {engine.id} have left?</h2>
          <p className="board-sub">
            Three R regression estimates at cycle <span className="num cycle-now">{record.cycle}</span> of {n}. Point estimates, not probabilities.
          </p>
        </header>
      )}

      <ul className="estimates" key={`estimates-${engine.id}`} aria-label={`Model estimates at cycle ${record.cycle}`}>
        {MODELS.map((m) => {
          const value = record.predictions[m.key];
          const error = outcome?.errors[m.key];
          const closest = outcome?.closest.includes(m.key);
          return (
            <li key={m.key} className={`est model-${m.key}${closest ? " is-closest" : ""}`}>
              <div className="est-head">
                <span className={`mark mark-${m.key}`} aria-hidden="true" />
                <span className="est-name">
                  <strong>{m.label}</strong>
                  <small>{m.formula}</small>
                </span>
                {closest && <span className="closest-chip">Closest</span>}
                <span className="est-value">
                  <span className="num">{cycles1(value)}</span>
                  <small>cycles</small>
                </span>
              </div>
              <div className="est-track" aria-hidden="true">
                <span className="est-rail" />
                {outcome && error !== undefined && (
                  <>
                    <span
                      className={`est-error ${error >= 0 ? "is-over" : "is-under"}`}
                      style={{ left: pct(Math.min(value, outcome.actual)), width: pct(Math.abs(error)) }}
                    />
                    <span className="est-truth" style={{ left: pct(outcome.actual) }} />
                  </>
                )}
                <span className={`dot dot-${m.key}`} style={{ left: pct(value) }} />
              </div>
              {error !== undefined && (
                <p className="est-miss">
                  <span className="num">{signedCycles(error)}</span> {describeError(error)}
                </p>
              )}
            </li>
          );
        })}
        <li className="est-axis" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="tick" style={{ left: pct(t) }}>{t}</span>
          ))}
          {outcome && <span className="axis-truth" style={{ left: pct(outcome.actual) }}>Actual {outcome.actual}</span>}
        </li>
      </ul>

      <div className="board-foot">
        {outcome && verdict ? (
          <>
            <p className="sensor-answer">
              Did adding sensors help Engine {engine.id}? <strong>{verdict.answer}.</strong> {verdict.detail}
            </p>
            <button type="button" className="btn btn-fleet" onClick={onFleet}>
              How did the models do across all engines? <span aria-hidden="true">↓</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={`btn btn-reveal${atEnd ? " is-primary" : ""}`}
              onClick={atEnd ? onReveal : onEnd}
              aria-describedby="reveal-hint"
            >
              {atEnd ? "Reveal actual remaining life" : `Go to final cycle ${n}`}
            </button>
            <p id="reveal-hint" className="hint">
              {atEnd
                ? `Cycle ${n} is the last recorded cycle, the only one with an official answer.`
                : `The official answer exists only for the last recorded cycle (${n}).`}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
