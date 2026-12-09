"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { bandOf, recordAt, type Band } from "@/lib/dashboard";
import { SENSORS, type Engine, type ModelKey, type SensorKey } from "@/lib/fleet";
import { fmt1, signed } from "./chart";
import type { Strings } from "./i18n";
import type { FlightView } from "./FlightScene";
import { useSiteLanguage } from "@/lib/lang";

const FlightScene = dynamic(() => import("./FlightScene"), { ssr: false, loading: () => <div className="flight-loading" /> });

const BAND_ICON: Record<Band, string> = { good: "●", watch: "◆", plan: "▲", ground: "■" };
const BASELINE_FLIGHTS = 10;

export function LiveAircraft({ t, engine, model, progress, playing, onPlay }: {
  t: Strings;
  engine: Engine;
  model: ModelKey;
  progress: number;
  playing: boolean;
  onPlay: () => void;
}) {
  const [lang] = useSiteLanguage();
  const [view, setView] = useState<FlightView>("aircraft");
  const [cutaway, setCutaway] = useState(true);
  const [exploded, setExploded] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [guide, setGuide] = useState(false);

  // Stop rendering the 3D scene while it is scrolled out of view.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const rec = recordAt(engine, progress);
  const n = engine.cycles.length;
  const rul = rec.predictions[model];
  const band = bandOf(rul);
  const health = Math.min(1, Math.max(0, rul / 150));
  const smoke = Math.min(1, Math.max(0, (75 - rul) / 75));
  const atEnd = rec.cycle === n;
  const caution = band === "plan" || band === "ground";

  const baseline = (key: SensorKey) => {
    const first = engine.cycles.slice(0, BASELINE_FLIGHTS);
    return first.reduce((a, c) => a + c.sensors[key], 0) / first.length;
  };
  const deltas = Object.fromEntries(SENSORS.map((s) => [s.key, rec.sensors[s.key] - baseline(s.key)])) as Record<SensorKey, number>;

  const story = t.narrate({
    band,
    flight: rec.cycle,
    flights: n,
    rul: fmt1(rul),
    model: t.models[model],
    t30: signed(deltas.sensor_3),
    actual: atEnd ? engine.actualRul : null,
    error: atEnd ? signed(rul - engine.actualRul) : null,
  });

  return (
    <section className="card live" aria-labelledby="live-h">
      <header className="card-head">
        <div>
          <h2 id="live-h">{t.liveTitle(engine.id)}</h2>
          <p className="lede">{t.liveLede}</p>
        </div>
        <div className="live-actions">
          <button type="button" className="btn btn-primary" onClick={onPlay}>
            {playing ? t.pause : t.playLife}
          </button>
          <button type="button" className="chip" aria-expanded={guide} onClick={() => setGuide(!guide)}>
            {t.guideToggle}
          </button>
        </div>
      </header>

      <div className="live-stage" ref={box}>
        <FlightScene
          view={view}
          health={health}
          smoke={smoke}
          running={visible}
          onEngineClick={() => setView("engine")}
          cutaway={cutaway}
          exploded={exploded}
          lang={lang}
        />

        <div className="hud hud-status">
          <span className={`hud-band band-${band}`}>
            <span aria-hidden="true">{BAND_ICON[band]}</span> {t.bands[band]}
          </span>
          <span className="hud-flight">
            {t.flight} <b className="mono">{rec.cycle}</b> / {n}
          </span>
          <span className="hud-rul">
            {t.models[model]} <b className="mono">{fmt1(rul)}</b> {t.cycles}
          </span>
        </div>

        <div className={caution ? "hud caution is-on" : "hud caution"} role="status" aria-live="polite">
          <span className="caution-lamp" aria-hidden="true" />
          {caution ? (band === "ground" ? t.cautionGround : t.cautionPlan) : t.cautionOff}
        </div>

        <dl className="hud hud-gauges">
          {SENSORS.map((s) => (
            <div key={s.key} className="gauge">
              <dt>
                <b>{t.sensorTag[s.key]}</b> {t.sensorName[s.key]}
              </dt>
              <dd>
                <span className="mono">{rec.sensors[s.key].toFixed(s.key === "sensor_11" ? 2 : 1)}</span>
                <small>{t.sensorUnit[s.key]}</small>
                <span className="gauge-delta mono" title={t.vsFirst}>
                  {deltas[s.key] >= 0 ? "▲" : "▼"} {signed(deltas[s.key], s.key === "sensor_11" ? 2 : 1)}
                </span>
              </dd>
            </div>
          ))}
          <p className="gauge-note">{t.vsFirst}</p>
        </dl>

        <p className="hud narration" aria-live="polite">
          {story}
        </p>

        <div className="life-bar" aria-hidden="true">
          <span style={{ width: `${(rec.cycle / n) * 100}%` }} />
        </div>
      </div>

      <div className="live-toolbar">
        {view === "aircraft" ? (
          <>
            <span className="live-hint">{t.openEngineHint}</span>
            <button type="button" className="chip" onClick={() => setView("engine")}>
              {t.openEngine}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="chip" onClick={() => setView("aircraft")}>
              {t.backToAircraft}
            </button>
            <label className="toggle">
              <input type="checkbox" checked={cutaway} onChange={(e) => setCutaway(e.target.checked)} /> {t.cutaway}
            </label>
            <label className="toggle">
              <input type="checkbox" checked={exploded} onChange={(e) => setExploded(e.target.checked)} /> {t.exploded}
            </label>
            <span className="live-hint">{t.engineViewHint}</span>
          </>
        )}
      </div>

      {guide && (
        <ol className="guide">
          {t.guide.map(([title, body]) => (
            <li key={title}>
              <b>{title}</b> {body}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
