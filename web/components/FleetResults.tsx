import { useMemo, useState, type RefObject } from "react";
import { MODELS, closestCounts, type Engine, type ScoreRow } from "@/lib/fleet";
import type { HomeStrings } from "./homeStrings";

type Cohort = "all_test_endpoints" | "actual_rul_50_or_less" | "training_cv_pooled";
const METRICS = ["MAE", "RMSE", "bias"] as const;
const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}`;

interface Props {
  engines: Engine[];
  test: ScoreRow[];
  cv: ScoreRow[];
  headingRef: RefObject<HTMLHeadingElement | null>;
  t: HomeStrings;
}

export function FleetResults({ engines, test, cv, headingRef, t }: Props) {
  const [cohort, setCohort] = useState<Cohort>("all_test_endpoints");
  const rows = [...test, ...cv];
  const pick = (scope: Cohort, model: string) => rows.find((r) => r.scope === scope && r.model === model)!;
  const engineCount = (scope: Cohort) => pick(scope, "expanded").engines;
  const official = cohort !== "training_cv_pooled";
  const scores = MODELS.map((m) => pick(cohort, m.key));
  const errorMax = Math.max(...scores.map((s) => s.RMSE));
  const biasMax = Math.max(...scores.map((s) => Math.abs(s.bias)));
  const nearFailure = cohort === "actual_rul_50_or_less";

  const counts = useMemo(
    () => ({
      all_test_endpoints: closestCounts(engines),
      actual_rul_50_or_less: closestCounts(engines, (e) => e.actualRul <= 50),
    }),
    [engines],
  );
  const closest = official ? counts[cohort] : null;

  const age = pick(cohort, "age");
  const expanded = pick(cohort, "expanded");
  const cvTerms = cv[0]?.expandedTerms ?? null;
  const options: { key: Cohort; label: string; badge: string }[] = [
    { key: "all_test_endpoints", label: t.cohorts.all_test_endpoints(engineCount("all_test_endpoints")), badge: t.officialBadge },
    { key: "actual_rul_50_or_less", label: t.cohorts.actual_rul_50_or_less(engineCount("actual_rul_50_or_less")), badge: t.officialBadge },
    { key: "training_cv_pooled", label: t.cohorts.training_cv_pooled(engineCount("training_cv_pooled")), badge: t.cvBadge },
  ];

  return (
    <section id="fleet" className="fleet" aria-labelledby="fleet-title">
      <div className="fleet-head">
        <p className="eyebrow">{t.fleetEyebrow}</p>
        <h2 id="fleet-title" ref={headingRef} tabIndex={-1}>{t.toFleet}</h2>
      </div>

      <fieldset className="segmented cohort-pick">
        <legend>{t.cohort}</legend>
        {options.map((o) => (
          <label key={o.key}>
            <input type="radio" name="cohort" value={o.key} checked={cohort === o.key} onChange={() => setCohort(o.key)} />
            <span>
              <small>{o.badge}</small>
              {o.label}
            </span>
          </label>
        ))}
      </fieldset>

      <div className={`source-badge ${official ? "is-official" : "is-cv"}`}>
        <strong>{official ? t.officialTitle : t.cvTitle}</strong>
        <span>{official ? t.officialBody : t.cvBody}</span>
      </div>

      <div className="metrics">
        {METRICS.map((metric) => (
          <div key={metric} className="metric">
            <h3>{t.metrics[metric][0]}<span className="unit">{t.unitCycles}</span></h3>
            <p className="metric-def">{t.metrics[metric][1]}</p>
            <dl className="bars">
              {scores.map((s) => {
                const value = s[metric];
                const width = metric === "bias" ? Math.abs(value) / biasMax : value / errorMax;
                return (
                  <div key={s.model} className={`bar-row model-${s.model}`}>
                    <dt>
                      <span className={`mark mark-${s.model}`} aria-hidden="true" />
                      {t.models[s.model]}
                    </dt>
                    <dd>
                      <span className="bar-track" aria-hidden="true">
                        <span className="bar" style={{ width: `${width * 100}%` }} />
                      </span>
                      <span className="num" dir="ltr">{metric === "bias" ? signed(value) : value.toFixed(2)}</span>
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        ))}
      </div>

      <div className="findings">
        <p>{t.overall(<span className="num">{expanded.MAE.toFixed(2)}</span>, <span className="num">{age.MAE.toFixed(2)}</span>, (age.MAE - expanded.MAE).toFixed(2))}</p>
        {nearFailure ? (
          <p>{t.limitNear(<bdi dir="ltr" className="num">{signed(expanded.bias)}</bdi>, expanded.engines, Math.round(expanded.bias))}</p>
        ) : (
          <p>{t.limitAll(scores.every((s) => s.bias > 0), official)}</p>
        )}
        {!official && cvTerms && (
          <p>{t.selection(cvTerms.includes("|") ? t.foldsChose(cvTerms) : t.everyFold(cvTerms.replace(/sensor_/g, t.sensorWord)))}</p>
        )}
      </div>

      {closest && (
        <div className="closest-counts">
          <h3>{t.closestTitle}</h3>
          <p className="metric-def">{t.closestDef}</p>
          <ul>
            {MODELS.map((m) => (
              <li key={m.key} className={`model-${m.key}`}>
                <span className={`mark mark-${m.key}`} aria-hidden="true" />
                {t.models[m.key]} <span className="num">{closest.sole[m.key]}</span>
              </li>
            ))}
            <li>
              {t.ties} <span className="num">{closest.ties}</span>
            </li>
          </ul>
          <p className="hint">{t.closestTotal(closest.engines)}</p>
        </div>
      )}
    </section>
  );
}
