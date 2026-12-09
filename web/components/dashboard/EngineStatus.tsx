"use client";

// Status card for the engine clicked in the fleet grid: its condition at the current
// replay position, every model's estimate, sensor drift, and a button to fly its life.
import { bandOf, recordAt, trueRulAt, type Band } from "@/lib/dashboard";
import { MODELS, SENSORS, type Engine, type ModelKey } from "@/lib/fleet";
import { MODEL_VAR, fmt1, signed } from "./chart";
import type { Strings } from "./i18n";

const BAND_ICON: Record<Band, string> = { good: "●", watch: "◆", plan: "▲", ground: "■" };
const SCALE = 200;

export function EngineStatus({ t, engine, model, progress, onSimulate, onCharts }: {
  t: Strings;
  engine: Engine;
  model: ModelKey;
  progress: number;
  onSimulate: () => void;
  onCharts: () => void;
}) {
  const rec = recordAt(engine, progress);
  const n = engine.cycles.length;
  const band = bandOf(rec.predictions[model]);
  const first = engine.cycles.slice(0, 10);
  const drift = (key: (typeof SENSORS)[number]["key"]) => rec.sensors[key] - first.reduce((a, c) => a + c.sensors[key], 0) / first.length;

  return (
    <article className={`engine-status tone-${band}`} aria-labelledby="status-h" key={engine.id}>
      <header>
        <div>
          <h3 id="status-h">
            {t.engine} {engine.id}
          </h3>
          <p>
            {t.statusNow} · {t.flight} <b className="mono">{rec.cycle}</b> / {n}
          </p>
        </div>
        <span className={`status-badge tone-${band}`}>
          <span aria-hidden="true">{BAND_ICON[band]}</span> {t.bands[band]}
        </span>
      </header>

      <ul className="status-models">
        {MODELS.map((m) => {
          const v = rec.predictions[m.key];
          return (
            <li key={m.key} className={m.key === model ? "is-chosen" : ""}>
              <span className="status-name">{t.models[m.key]}</span>
              <span className="status-track">
                <span style={{ width: `${Math.min(100, (v / SCALE) * 100)}%`, background: MODEL_VAR[m.key] }} />
              </span>
              <b className="mono">{fmt1(v)}</b>
            </li>
          );
        })}
        <li className="status-official">
          <span className="status-name">{t.officialNow}</span>
          <span className="status-track">
            <span style={{ width: `${Math.min(100, (trueRulAt(engine, rec.cycle) / SCALE) * 100)}%` }} />
          </span>
          <b className="mono">{trueRulAt(engine, rec.cycle)}</b>
        </li>
      </ul>
      <p className="status-note">{t.officialNote}</p>

      <dl className="status-sensors">
        {SENSORS.map((s) => (
          <div key={s.key}>
            <dt>{t.sensorTag[s.key]}</dt>
            <dd className="mono">{signed(drift(s.key), s.key === "sensor_11" ? 2 : 1)}</dd>
          </div>
        ))}
        <p>{t.vsFirst}</p>
      </dl>

      <div className="status-actions">
        <button type="button" className="btn btn-primary" onClick={onSimulate}>
          {t.simulate}
        </button>
        <button type="button" className="chip" onClick={onCharts}>
          {t.viewCharts}
        </button>
      </div>
    </article>
  );
}
