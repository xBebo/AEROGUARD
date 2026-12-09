"use client";

import { planner, safeThreshold, type Decision } from "@/lib/dashboard";
import { MODELS, type Engine, type ModelKey } from "@/lib/fleet";
import { MODEL_VAR, Swatch } from "./chart";
import type { Strings } from "./i18n";

const DECISIONS: { key: Decision; icon: string }[] = [
  { key: "caught", icon: "✓" },
  { key: "missed", icon: "✕" },
  { key: "false_alarm", icon: "!" },
  { key: "clear", icon: "" },
];

export function Planner({ t, engines, threshold, setThreshold, due, setDue, onSelect }: {
  t: Strings;
  engines: Engine[];
  threshold: number;
  setThreshold: (v: number) => void;
  due: number;
  setDue: (v: number) => void;
  onSelect: (id: number) => void;
}) {
  const label: Record<Decision, string> = { caught: t.caught, missed: t.missed, false_alarm: t.falseAlarm, clear: t.clear };
  const results = MODELS.map((m) => ({ key: m.key, r: planner(engines, m.key, threshold, due) }));
  const dueCount = engines.filter((e) => e.actualRul <= due).length;
  const safe = MODELS.map((m) => {
    const st = safeThreshold(engines, m.key, due);
    const r = planner(engines, m.key, st, due);
    return { key: m.key as ModelKey, threshold: st, falseAlarm: r.falseAlarm, wasted: Math.round(r.wastedLife) };
  });
  const maxWaste = Math.max(1, ...safe.map((s) => s.wasted));

  return (
    <section className="card dash-planner" aria-labelledby="planner-h">
      <header className="card-head">
        <div>
          <h2 id="planner-h">{t.plannerTitle}</h2>
          <p className="lede">{t.plannerLede}</p>
        </div>
      </header>

      <div className="planner-controls">
        <label className="range">
          <span>
            {t.threshold} <b className="mono">{threshold}</b> {t.cycles}
          </span>
          <input type="range" min={0} max={150} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />
        </label>
        <label className="range">
          <span>
            {t.due} <b className="mono">{due}</b> {t.cycles} · <b className="mono">{dueCount}</b>
          </span>
          <input type="range" min={5} max={60} value={due} onChange={(e) => setDue(Number(e.target.value))} />
        </label>
      </div>

      <ul className="decision-legend">
        {DECISIONS.map((d) => (
          <li key={d.key}>
            <i className={`unit unit-${d.key}`} aria-hidden="true">
              {d.icon}
            </i>
            {label[d.key]}
          </li>
        ))}
      </ul>

      <div className="planner-grid">
        {results.map(({ key, r }) => (
          <figure key={key} className="planner-model">
            <figcaption>
              <Swatch color={MODEL_VAR[key]} shape="dot" /> {t.models[key]}
              <button type="button" className="chip" onClick={() => setThreshold(safe.find((s) => s.key === key)!.threshold)}>
                {t.findSafe}
              </button>
            </figcaption>
            <div className="units" role="list" aria-label={t.models[key]}>
              {engines.map((e, i) => {
                const d = r.decisions[i]!;
                return (
                  <button
                    key={e.id}
                    type="button"
                    role="listitem"
                    className={`unit unit-${d}`}
                    title={`${t.engine} ${e.id} · ${label[d]}`}
                    aria-label={`${t.engine} ${e.id}: ${label[d]}`}
                    onClick={() => onSelect(e.id)}
                  >
                    {DECISIONS.find((x) => x.key === d)!.icon}
                  </button>
                );
              })}
            </div>
            <dl className="planner-stats">
              <div>
                <dt>{t.caught}</dt>
                <dd className="mono">{r.caught}</dd>
              </div>
              <div className={r.missed ? "is-bad" : ""}>
                <dt>{t.missed}</dt>
                <dd className="mono">{r.missed}</dd>
              </div>
              <div>
                <dt>{t.falseAlarm}</dt>
                <dd className="mono">{r.falseAlarm}</dd>
              </div>
              <div>
                <dt>{t.wasted}</dt>
                <dd className="mono">
                  {Math.round(r.wastedLife)} <small>{t.cycles}</small>
                </dd>
              </div>
            </dl>
          </figure>
        ))}
      </div>

      <div className="safe-cost">
        <h3 className="mini-h">{t.safeTitle}</h3>
        <p className="lede">{t.safeLede(dueCount)}</p>
        <ul className="hbars">
          {safe.map((s) => (
            <li key={s.key}>
              <span className="hbar-name">{t.models[s.key]}</span>
              <span className="hbar-track">
                <span className="hbar" style={{ width: `${(s.wasted / maxWaste) * 100}%`, background: MODEL_VAR[s.key] }} />
              </span>
              <span className="hbar-value">
                <b className="mono">{s.wasted}</b> {t.cycles}
                <small>{t.safeAt(s.threshold, s.falseAlarm)}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
