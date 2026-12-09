"use client";

// Endpoint accuracy views: estimate-vs-official scatter, per-model error strips and the
// R scorecard (test vs cross-validation).
import { useMemo, useState } from "react";
import { endpoint, endpointErrors } from "@/lib/dashboard";
import { MODELS, type Engine, type ModelKey, type ScoreRow } from "@/lib/fleet";
import { MODEL_VAR, Plot, Swatch, XAxis, YGrid, fmt1, linear, niceTicks, signed } from "./chart";
import type { Strings } from "./i18n";

export function Parity({ t, engines, selected, onSelect }: { t: Strings; engines: Engine[]; selected: number; onSelect: (id: number) => void }) {
  const [shown, setShown] = useState<Record<ModelKey, boolean>>({ age: true, age_sensor_3: false, expanded: true });
  const [hover, setHover] = useState<{ id: number; model: ModelKey } | null>(null);
  const W = 520;
  const H = 400;
  const M = { l: 56, r: 16, t: 14, b: 48 };
  const max = Math.max(...engines.flatMap((e) => [e.actualRul, ...MODELS.map((m) => endpoint(e).predictions[m.key])]));
  const ticks = niceTicks(0, max, 5);
  const top = ticks[ticks.length - 1]!;
  const x = linear(0, top, M.l, W - M.r);
  const y = linear(0, top, H - M.b, M.t);
  const he = hover ? engines.find((e) => e.id === hover.id) : null;

  return (
    <section className="card" aria-labelledby="parity-h">
      <header className="card-head">
        <div>
          <h2 id="parity-h">{t.parityTitle}</h2>
          <p className="lede">{t.parityLede}</p>
        </div>
      </header>
      <ul className="legend legend-toggle">
        {MODELS.map((m) => (
          <li key={m.key}>
            <button type="button" aria-pressed={shown[m.key]} onClick={() => setShown({ ...shown, [m.key]: !shown[m.key] })}>
              <Swatch color={MODEL_VAR[m.key]} shape="dot" /> {t.models[m.key]}
            </button>
          </li>
        ))}
      </ul>
      <Plot
        width={W}
        height={H}
        label={t.parityTitle}
        onLeave={() => setHover(null)}
        tip={
          he && hover
            ? {
                x: x(he.actualRul),
                y: y(endpoint(he).predictions[hover.model]),
                content: (
                  <>
                    <b>
                      {t.engine} {he.id}
                    </b>
                    <span className="tip-row">
                      <Swatch color={MODEL_VAR[hover.model]} shape="dot" /> {t.models[hover.model]} <b className="mono">{fmt1(endpoint(he).predictions[hover.model])}</b>
                    </span>
                    <span className="tip-row">
                      {t.official} <b className="mono">{he.actualRul}</b>
                    </span>
                  </>
                ),
              }
            : null
        }
      >
        <polygon points={`${x(0)},${y(0)} ${x(0)},${y(top)} ${x(top)},${y(top)}`} className="risk-zone" />
        <YGrid scale={y} ticks={ticks} x0={M.l} x1={W - M.r} label={t.predAxis} />
        <XAxis scale={x} ticks={ticks} y={H - M.b} x0={M.l} x1={W - M.r} label={t.actualAxis} />
        <line x1={x(0)} y1={y(0)} x2={x(top)} y2={y(top)} className="diag" />
        <text x={x(top * 0.04)} y={y(top * 0.93)} className="zone-label">
          {t.risky}
        </text>
        <text x={x(top * 0.96)} y={y(top * 0.06)} className="zone-label" textAnchor="end">
          {t.safeSide}
        </text>
        <text x={x(top * 0.7) + 6} y={y(top * 0.7) + 16} className="zone-label diag-label" transform={`rotate(-37 ${x(top * 0.7)} ${y(top * 0.7)})`}>
          {t.perfect}
        </text>
        {MODELS.filter((m) => shown[m.key]).map((m) =>
          engines.map((e) => (
            <circle
              key={`${m.key}${e.id}`}
              cx={x(e.actualRul)}
              cy={y(endpoint(e).predictions[m.key])}
              r={e.id === selected ? 6.5 : 4.5}
              fill={MODEL_VAR[m.key]}
              className={e.id === selected ? "ring is-selected" : "ring"}
              onPointerEnter={() => setHover({ id: e.id, model: m.key })}
              onClick={() => onSelect(e.id)}
            />
          )),
        )}
      </Plot>
    </section>
  );
}

export function ErrorStrips({ t, engines, test, selected, onSelect }: { t: Strings; engines: Engine[]; test: ScoreRow[]; selected: number; onSelect: (id: number) => void }) {
  const [hover, setHover] = useState<{ i: number; model: ModelKey } | null>(null);
  const W = 560;
  const ROW = 92;
  const M = { l: 16, r: 16, t: 8, b: 46 };
  const H = M.t + ROW * MODELS.length + M.b;
  const errors = useMemo(() => Object.fromEntries(MODELS.map((m) => [m.key, endpointErrors(engines, m.key)])) as Record<ModelKey, number[]>, [engines]);
  const lim = Math.ceil(Math.max(...Object.values(errors).flat().map(Math.abs)) / 25) * 25;
  const x = linear(-lim, lim, M.l, W - M.r);
  // Deterministic jitter so dots do not stack on one line.
  const jitter = (i: number) => (((i * 37) % 23) / 22 - 0.5) * (ROW - 44);
  const all = test.filter((r) => r.scope === "all_test_endpoints");

  return (
    <section className="card" aria-labelledby="error-h">
      <header className="card-head">
        <div>
          <h2 id="error-h">{t.errorTitle}</h2>
          <p className="lede">{t.errorLede}</p>
        </div>
      </header>
      <Plot
        width={W}
        height={H}
        label={t.errorTitle}
        onLeave={() => setHover(null)}
        tip={
          hover
            ? {
                x: x(errors[hover.model][hover.i]!),
                y: M.t + ROW * MODELS.findIndex((m) => m.key === hover.model) + ROW / 2 + jitter(hover.i),
                content: (
                  <>
                    <b>
                      {t.engine} {engines[hover.i]!.id}
                    </b>
                    <span className="tip-row">
                      {t.models[hover.model]} <b className="mono">{signed(errors[hover.model][hover.i]!)}</b> {t.cycles}
                    </span>
                  </>
                ),
              }
            : null
        }
      >
        <line x1={x(0)} x2={x(0)} y1={M.t} y2={H - M.b} className="zero" />
        {MODELS.map((m, row) => {
          const cy = M.t + ROW * row + ROW / 2;
          const bias = all.find((r) => r.model === m.key)?.bias ?? 0;
          return (
            <g key={m.key}>
              <text x={M.l} y={cy - ROW / 2 + 14} className="row-label">
                {t.models[m.key]}
              </text>
              {errors[m.key].map((err, i) => (
                <circle
                  key={i}
                  cx={x(err)}
                  cy={cy + 6 + jitter(i)}
                  r={engines[i]!.id === selected ? 5.5 : 3.6}
                  fill={MODEL_VAR[m.key]}
                  className={engines[i]!.id === selected ? "ring is-selected" : "ring"}
                  onPointerEnter={() => setHover({ i, model: m.key })}
                  onClick={() => onSelect(engines[i]!.id)}
                />
              ))}
              <line x1={x(bias)} x2={x(bias)} y1={cy - ROW / 2 + 20} y2={cy + ROW / 2 - 4} className="bias-line" />
              <text x={x(bias) + 6} y={cy - ROW / 2 + 14} className="bias-label">
                {t.biasR(signed(bias))}
              </text>
            </g>
          );
        })}
        <XAxis scale={x} ticks={niceTicks(-lim, lim, 8)} y={H - M.b} x0={M.l} x1={W - M.r} label={t.errorAxis} format={(v) => signed(v, 0)} />
      </Plot>
    </section>
  );
}

export function Scorecard({ t, test, cv }: { t: Strings; test: ScoreRow[]; cv: ScoreRow[] }) {
  const metrics = [
    { key: "MAE", label: "MAE" },
    { key: "RMSE", label: "RMSE" },
    { key: "bias", label: "Bias" },
  ] as const;
  const testAll = test.filter((r) => r.scope === "all_test_endpoints");
  const [table, setTable] = useState(false);
  return (
    <section className="card" aria-labelledby="score-h">
      <header className="card-head">
        <div>
          <h2 id="score-h">{t.scoreTitle}</h2>
          <p className="lede">{t.scoreLede}</p>
        </div>
        <button type="button" className="chip" onClick={() => setTable(!table)}>
          {table ? t.hideTable : t.table}
        </button>
      </header>
      <ul className="legend">
        <li>
          <i className="legend-bar" /> {t.test}
        </li>
        <li>
          <i className="legend-tick" /> {t.cv}
        </li>
      </ul>
      {table ? (
        <table className="score-table">
          <thead>
            <tr>
              <th />
              {metrics.map((m) => (
                <th key={m.key} colSpan={2}>
                  {m.label}
                </th>
              ))}
            </tr>
            <tr>
              <th />
              {metrics.map((m) => [<th key={`${m.key}t`}>{t.test}</th>, <th key={`${m.key}c`}>CV</th>])}
            </tr>
          </thead>
          <tbody>
            {MODELS.map((mod) => (
              <tr key={mod.key}>
                <th>{t.models[mod.key]}</th>
                {metrics.map((m) => [
                  <td key={`${m.key}t`} className="mono">
                    {fmt1(testAll.find((r) => r.model === mod.key)![m.key])}
                  </td>,
                  <td key={`${m.key}c`} className="mono">
                    {fmt1(cv.find((r) => r.model === mod.key)![m.key])}
                  </td>,
                ])}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="score-charts">
          {metrics.map((metric) => {
            const vals = MODELS.flatMap((m) => [testAll.find((r) => r.model === m.key)![metric.key], cv.find((r) => r.model === m.key)![metric.key]]);
            const top = niceTicks(0, Math.max(...vals), 4).at(-1)!;
            return (
              <figure key={metric.key} className="score-metric">
                <figcaption>{metric.label}</figcaption>
                <ul>
                  {MODELS.map((m) => {
                    const v = testAll.find((r) => r.model === m.key)![metric.key];
                    const c = cv.find((r) => r.model === m.key)![metric.key];
                    return (
                      <li key={m.key}>
                        <span className="vbar-track">
                          <span className="vbar" style={{ height: `${(v / top) * 100}%`, background: MODEL_VAR[m.key] }} />
                          <span className="vtick" style={{ bottom: `${(c / top) * 100}%` }} title={`${t.cv}: ${fmt1(c)}`} />
                        </span>
                        <b className="mono">{fmt1(v)}</b>
                        <small>{t.models[m.key]}</small>
                      </li>
                    );
                  })}
                </ul>
              </figure>
            );
          })}
        </div>
      )}
    </section>
  );
}
