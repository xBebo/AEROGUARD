"use client";

import { useState } from "react";
import { recordAt, trueRulAt } from "@/lib/dashboard";
import { MODELS, SENSORS, type Engine } from "@/lib/fleet";
import { MODEL_VAR, Plot, Swatch, XAxis, YGrid, fmt1, linear, niceTicks } from "./chart";
import type { Strings } from "./i18n";

const W = 660;
const H = 290;
const M = { l: 52, r: 112, t: 14, b: 44 };

export function EngineDetail({ t, engine, progress }: { t: Strings; engine: Engine; progress: number }) {
  const [hoverCycle, setHoverCycle] = useState<number | null>(null);
  const n = engine.cycles.length;
  const maxY = Math.max(trueRulAt(engine, 1), ...engine.cycles.flatMap((c) => MODELS.map((m) => c.predictions[m.key])));
  const x = linear(1, Math.max(2, n), M.l, W - M.r);
  const yTicks = niceTicks(0, maxY, 5);
  const y = linear(0, yTicks[yTicks.length - 1]!, H - M.b, M.t);
  const cursor = recordAt(engine, progress).cycle;
  const path = (get: (i: number) => number) => engine.cycles.map((c, i) => `${i ? "L" : "M"}${x(c.cycle).toFixed(1)},${y(get(i)).toFixed(1)}`).join("");
  const last = engine.cycles[n - 1]!;

  // End-of-line labels, nudged apart so they never overlap.
  const labels = [
    ...MODELS.map((m) => ({ key: m.key, text: t.models[m.key], color: MODEL_VAR[m.key], y: y(last.predictions[m.key]) })),
    { key: "official", text: t.official, color: "var(--text)", y: y(engine.actualRul) },
  ].sort((a, b) => a.y - b.y);
  for (let i = 1; i < labels.length; i++) labels[i]!.y = Math.max(labels[i]!.y, labels[i - 1]!.y + 14);

  const hc = hoverCycle ? engine.cycles[hoverCycle - 1] : null;

  return (
    <section className="card dash-detail" aria-labelledby="detail-h">
      <header className="card-head">
        <div>
          <h2 id="detail-h">{t.detailTitle(engine.id)}</h2>
          <p className="lede">{t.detailLede}</p>
        </div>
      </header>
      <ul className="legend">
        {MODELS.map((m) => (
          <li key={m.key}>
            <Swatch color={MODEL_VAR[m.key]} /> {t.models[m.key]}
          </li>
        ))}
        <li>
          <Swatch color="var(--text)" shape="dash" /> {t.official}
        </li>
      </ul>
      <Plot
        width={W}
        height={H}
        label={`${t.detailTitle(engine.id)}: ${t.detailLede}`}
        onLeave={() => setHoverCycle(null)}
        onMove={(px) => setHoverCycle(Math.min(n, Math.max(1, Math.round(x.invert(px)))))}
        tip={
          hc
            ? {
                x: x(hc.cycle),
                y: M.t + 6,
                content: (
                  <>
                    <b>
                      {t.cycle} {hc.cycle}
                    </b>
                    {MODELS.map((m) => (
                      <span key={m.key} className="tip-row">
                        <Swatch color={MODEL_VAR[m.key]} /> {t.models[m.key]} <b className="mono">{fmt1(hc.predictions[m.key])}</b>
                      </span>
                    ))}
                    <span className="tip-row">
                      <Swatch color="var(--text)" shape="dash" /> {t.official} <b className="mono">{trueRulAt(engine, hc.cycle)}</b>
                    </span>
                  </>
                ),
              }
            : null
        }
      >
        <YGrid scale={y} ticks={yTicks} x0={M.l} x1={W - M.r} />
        <XAxis scale={x} ticks={niceTicks(1, n, 6).filter((v) => v >= 1)} y={H - M.b} x0={M.l} x1={W - M.r} label={t.cycle} />
        <line x1={x(cursor)} x2={x(cursor)} y1={M.t} y2={H - M.b} className="cursor" />
        <path d={path((i) => trueRulAt(engine, i + 1))} className="truth" />
        {MODELS.map((m) => (
          <path key={m.key} d={path((i) => engine.cycles[i]!.predictions[m.key])} fill="none" stroke={MODEL_VAR[m.key]} strokeWidth={2} strokeLinejoin="round" />
        ))}
        {hc && (
          <g>
            <line x1={x(hc.cycle)} x2={x(hc.cycle)} y1={M.t} y2={H - M.b} className="crosshair" />
            {MODELS.map((m) => (
              <circle key={m.key} cx={x(hc.cycle)} cy={y(hc.predictions[m.key])} r={4} fill={MODEL_VAR[m.key]} className="ring" />
            ))}
          </g>
        )}
        {labels.map((l) => (
          <g key={l.key}>
            <circle cx={W - M.r + 6} cy={l.y} r={3} fill={l.color} />
            <text x={W - M.r + 13} y={l.y + 4} className="end-label">
              {l.text}
            </text>
          </g>
        ))}
      </Plot>

      <h3 className="mini-h">{t.sensors}</h3>
      <div className="sparks">
        {SENSORS.map((s) => (
          <Spark key={s.key} label={s.label} values={engine.cycles.map((c) => c.sensors[s.key])} hover={hoverCycle} cursor={cursor} />
        ))}
      </div>
    </section>
  );
}

function Spark({ label, values, hover, cursor }: { label: string; values: number[]; hover: number | null; cursor: number }) {
  const w = 200;
  const h = 56;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const x = linear(1, Math.max(2, values.length), 4, w - 4);
  const y = linear(lo, hi, h - 6, 6);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i + 1).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const shown = hover ?? cursor;
  return (
    <figure className="spark">
      <figcaption>
        {label} <b className="mono">{values[shown - 1]?.toFixed(2)}</b>
      </figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <path d={d} fill="none" stroke="var(--eng-line)" strokeWidth={1.5} opacity={0.85} />
        <line x1={x(cursor)} x2={x(cursor)} y1={0} y2={h} className="cursor" />
        {hover && <line x1={x(hover)} x2={x(hover)} y1={0} y2={h} className="crosshair" />}
      </svg>
    </figure>
  );
}
