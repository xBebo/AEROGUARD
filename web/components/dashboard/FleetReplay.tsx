"use client";

import { useState } from "react";
import { BANDS, bandOf, countBands, recordAt, type Band } from "@/lib/dashboard";
import { MODELS, type Engine, type ModelKey } from "@/lib/fleet";
import { MODEL_VAR, fmt1 } from "./chart";
import { EngineStatus } from "./EngineStatus";
import type { Strings } from "./i18n";

const BAND_ICON: Record<Band, string> = { good: "●", watch: "◆", plan: "▲", ground: "■" };

export function FleetReplay({ t, engines, model, setModel, progress, setProgress, playing, setPlaying, selected, onSelect, onSimulate, onCharts }: {
  t: Strings;
  engines: Engine[];
  model: ModelKey;
  setModel: (m: ModelKey) => void;
  progress: number;
  setProgress: (p: number) => void;
  playing: boolean;
  setPlaying: (p: boolean) => void;
  selected: number;
  onSelect: (id: number) => void;
  onSimulate: (id: number) => void;
  onCharts: () => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const counts = countBands(engines, model, progress);
  const focus = engines.find((e) => e.id === (hover ?? selected));
  const rec = focus ? recordAt(focus, progress) : null;
  const atEnd = progress >= 1;
  const selectedEngine = engines.find((e) => e.id === selected);

  return (
    <section className="card dash-replay" aria-labelledby="replay-h">
      <header className="card-head">
        <div>
          <h2 id="replay-h">{t.replayTitle}</h2>
          <p className="lede">{t.replayLede}</p>
        </div>
        <div className="seg" role="group" aria-label={t.model}>
          {MODELS.map((m) => (
            <button key={m.key} type="button" aria-pressed={model === m.key} onClick={() => setModel(m.key)}>
              <i className="seg-dot" style={{ background: MODEL_VAR[m.key] }} />
              {t.models[m.key]}
            </button>
          ))}
        </div>
      </header>

      <div className="replay-controls">
        <button type="button" className="btn btn-primary" onClick={() => setPlaying(!playing)}>
          {playing ? t.pause : t.play}
        </button>
        <label className="range">
          <span>
            {t.progress} <b className="mono">{Math.round(progress * 100)}%</b> <small>{t.ofLife}</small>
          </span>
          <input type="range" min={0} max={100} value={Math.round(progress * 100)} onChange={(e) => (setPlaying(false), setProgress(Number(e.target.value) / 100))} />
        </label>
      </div>

      <ul className="band-legend">
        {[...BANDS].reverse().map((b) => (
          <li key={b.key} className={`band-${b.key}`}>
            <span aria-hidden="true">{BAND_ICON[b.key]}</span> {t.bands[b.key]} <b className="mono">{counts[b.key]}</b>
          </li>
        ))}
      </ul>

      <div className="fleet-grid" role="group" aria-label={t.replayTitle} onPointerLeave={() => setHover(null)}>
        {engines.map((e) => {
          const r = recordAt(e, progress);
          const rul = r.predictions[model];
          const band = bandOf(rul);
          return (
            <button
              key={e.id}
              type="button"
              className={`cell band-${band}${e.id === selected ? " is-selected" : ""}`}
              style={{ "--life": Math.min(1, rul / 200) } as React.CSSProperties}
              aria-label={`${t.engine} ${e.id}: ${fmt1(rul)} ${t.cycles}, ${t.bands[band]}`}
              aria-pressed={e.id === selected}
              onPointerEnter={() => setHover(e.id)}
              onFocus={() => setHover(e.id)}
              onClick={() => onSelect(e.id)}
            >
              <span>{e.id}</span>
            </button>
          );
        })}
      </div>

      <p className="fleet-readout" aria-live="polite">
        {focus && rec ? (
          <>
            <b>
              {t.engine} {focus.id}
            </b>{" "}
            · {t.cycle} {rec.cycle}/{focus.cycles.length} · {t.models[model]}{" "}
            <b className="mono">
              {fmt1(rec.predictions[model])} {t.cycles}
            </b>{" "}
            · <span className={`band-text band-${bandOf(rec.predictions[model])}`}>{t.bands[bandOf(rec.predictions[model])]}</span>
            {atEnd && (
              <>
                {" "}
                · {t.officialEnd} <b className="mono">{focus.actualRul}</b>
              </>
            )}
          </>
        ) : (
          t.hoverHint
        )}
      </p>

      {selectedEngine && (
        <EngineStatus t={t} engine={selectedEngine} model={model} progress={progress} onSimulate={() => onSimulate(selectedEngine.id)} onCharts={onCharts} />
      )}
    </section>
  );
}
