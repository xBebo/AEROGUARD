import { useMemo, useState, type CSSProperties, type RefObject } from "react";
import { MODELS, endpointOutcome, modelLabel, type Engine, type ModelKey, type ScoreRow } from "@/lib/fleet";

type Cohort = "all_test_endpoints" | "actual_rul_50_or_less" | "training_cv_pooled";
const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}`;
const sensorName = (term: string) => term.trim().replace(/^sensor_/, "Sensor ");

interface Props {
  engines: Engine[];
  test: ScoreRow[];
  cv: ScoreRow[];
  headingRef: RefObject<HTMLHeadingElement | null>;
}

export function FleetResults({ engines, test, cv, headingRef }: Props) {
  const [cohort, setCohort] = useState<Cohort>("all_test_endpoints");
  const rows = [...test, ...cv];
  const pick = (scope: Cohort, model: ModelKey) => rows.find((r) => r.scope === scope && r.model === model)!;
  const engineCount = (scope: Cohort) => pick(scope, "expanded").engines;
  const official = cohort !== "training_cv_pooled";
  const nearFailure = cohort === "actual_rul_50_or_less";
  const scores = MODELS.map((m) => pick(cohort, m.key));
  const [age, , expanded] = scores as [ScoreRow, ScoreRow, ScoreRow];
  const maeMax = Math.max(...scores.map((s) => s.MAE));
  const rmseMax = Math.max(...scores.map((s) => s.RMSE));
  const biasSpan = Math.max(...scores.map((s) => Math.abs(s.bias))) * 1.1;

  // Endpoint closest model per official test engine, compared at full precision.
  const cells = useMemo(
    () => engines.map((e) => ({ id: e.id, near: e.actualRul <= 50, closest: endpointOutcome(e).closest })),
    [engines],
  );
  const shown = official ? cells.filter((c) => !nearFailure || c.near) : [];
  const sole = (key: ModelKey) => shown.filter((c) => c.closest.length === 1 && c.closest[0] === key).length;
  const ties = shown.filter((c) => c.closest.length > 1).length;

  const terms = cv[0]?.expandedTerms ?? null;
  const sameTerms = terms !== null && !terms.includes("|");
  const added = sameTerms ? terms.split("+").map(sensorName).filter((t) => t !== "Sensor 3") : [];

  const options: { key: Cohort; label: string; badge: string }[] = [
    { key: "all_test_endpoints", label: `All ${engineCount("all_test_endpoints")} test engines`, badge: "Official test" },
    { key: "actual_rul_50_or_less", label: `Near failure: actual RUL ≤ 50 (${engineCount("actual_rul_50_or_less")})`, badge: "Official test" },
    { key: "training_cv_pooled", label: `${engineCount("training_cv_pooled")} training engines`, badge: "Training CV" },
  ];

  return (
    <section id="fleet" className="fleet" aria-labelledby="fleet-title">
      <header className="fleet-head">
        <p className="kicker">Fleet evidence</p>
        <h2 id="fleet-title" ref={headingRef} tabIndex={-1}>How did the models do across all engines?</h2>
        <fieldset className="cohorts">
          <legend className="sr-only">Cohort</legend>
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
        <p className={`source ${official ? "is-official" : "is-cv"}`}>
          <strong>{official ? "Official test set" : "Training cross-validation"}</strong>{" "}
          {official
            ? "One scored prediction per engine, at its last recorded cycle, against the official RUL. Predictions bounded at zero, as in R."
            : "Grouped 5-fold CV on the run-to-failure training engines, one held-out checkpoint per engine. Not the official test; no zero bound here."}
        </p>
      </header>

      <div className="fleet-grid">
        <article className="panel panel-mae" aria-labelledby="mae-title">
          <h3 id="mae-title">Average miss <span>MAE in cycles · lower is better</span></h3>
          <p className="mae-step" aria-hidden="true">
            {scores.map((s, i) => (
              <span key={s.model} className={`mae-step-item model-${s.model}`}>
                {i > 0 && <span className="mae-arrow">→</span>}
                <span className="num">{s.MAE.toFixed(2)}</span>
              </span>
            ))}
          </p>
          <p className="mae-delta">
            The expanded model misses by <strong className="num">{(age.MAE - expanded.MAE).toFixed(2)}</strong> fewer cycles on average
            than age alone ({age.MAE.toFixed(2)} → {expanded.MAE.toFixed(2)}).
          </p>
          <dl className="bars">
            {scores.map((s) => (
              <div key={s.model} className={`bar-row model-${s.model}`}>
                <dt><span className={`mark mark-${s.model}`} aria-hidden="true" />{modelLabel(s.model)}</dt>
                <dd>
                  <span className="bar-track" aria-hidden="true"><span className="bar" style={{ width: `${(s.MAE / maeMax) * 100}%` }} /></span>
                  <span className="num">{s.MAE.toFixed(2)}</span>
                </dd>
              </div>
            ))}
          </dl>
          <h4>RMSE <span>large misses count more</span></h4>
          <dl className="bars bars-thin">
            {scores.map((s) => (
              <div key={s.model} className={`bar-row model-${s.model}`}>
                <dt><span className={`mark mark-${s.model}`} aria-hidden="true" />{modelLabel(s.model)}</dt>
                <dd>
                  <span className="bar-track" aria-hidden="true"><span className="bar" style={{ width: `${(s.RMSE / rmseMax) * 100}%` }} /></span>
                  <span className="num">{s.RMSE.toFixed(2)}</span>
                </dd>
              </div>
            ))}
          </dl>
        </article>

        <article className={`panel panel-bias${nearFailure ? " is-near" : ""}`} aria-labelledby="bias-title">
          <h3 id="bias-title">Direction of the miss <span>signed bias = mean of estimate − actual. Positive: said more life remained than really did</span></h3>
          <p className="bias-callout">
            <span className="num bias-number">{signed(expanded.bias)}</span>
            <span>
              {nearFailure ? (
                <>For the <strong>{expanded.engines} engines with 50 or fewer cycles left</strong>, the expanded model said about{" "}
                  <strong>{Math.round(expanded.bias)} more cycles</strong> remained than really did, on average.</>
              ) : (
                <>The expanded model said <strong>{Math.abs(expanded.bias).toFixed(1)} {expanded.bias >= 0 ? "more" : "fewer"} cycles</strong> remained
                  than really did, on average, across {expanded.engines} {official ? "test" : "training"} engines.</>
              )}
            </span>
          </p>
          <div className="diverge" role="img" aria-label={`Signed bias: ${scores.map((s) => `${modelLabel(s.model)} ${signed(s.bias)}`).join(", ")} cycles`}>
            <div className="diverge-axis" aria-hidden="true">
              <span>← pessimistic</span>
              <span>optimistic →</span>
            </div>
            {scores.map((s) => {
              const w = (Math.abs(s.bias) / biasSpan) * 50;
              return (
                <div key={s.model} className={`diverge-row model-${s.model}`} aria-hidden="true">
                  <span className="diverge-name">{modelLabel(s.model)}</span>
                  <span className="diverge-track">
                    <span className="diverge-zero" />
                    <span className="bar" style={{ left: s.bias >= 0 ? "50%" : `${50 - w}%`, width: `${w}%` } as CSSProperties} />
                  </span>
                  <span className="num diverge-value">{signed(s.bias)}</span>
                </div>
              );
            })}
          </div>
          {!nearFailure && official && (
            <button type="button" className="btn btn-quiet" onClick={() => setCohort("actual_rul_50_or_less")}>
              Show engines near failure (actual RUL ≤ 50)
            </button>
          )}
          {nearFailure && (
            <p className="hint">That is the optimistic direction, and it appears where remaining life is shortest.</p>
          )}
        </article>

        <article className="panel panel-closest" aria-labelledby="closest-title">
          {official ? (
            <>
              <h3 id="closest-title">Closest model, engine by engine <span>{shown.length} endpoints</span></h3>
              <ol className="waffle" aria-hidden="true">
                {shown.map((c) => (
                  <li
                    key={c.id}
                    className={c.closest.length > 1 ? "is-tie" : `model-${c.closest[0]}`}
                    title={`Engine ${c.id}: ${c.closest.length > 1 ? "tie" : modelLabel(c.closest[0]!)}`}
                  />
                ))}
              </ol>
              <ul className="waffle-key">
                {MODELS.map((m) => (
                  <li key={m.key} className={`model-${m.key}`}>
                    <span className={`mark mark-${m.key}`} aria-hidden="true" />
                    {m.label} <strong className="num">{sole(m.key)}</strong>
                  </li>
                ))}
                <li className="is-tie"><span className="mark mark-tie" aria-hidden="true" />Tie <strong className="num">{ties}</strong></li>
              </ul>
              <p className="hint">One square per engine, in engine order. Even the best model is not closest for every engine.</p>
            </>
          ) : (
            <>
              <h3 id="closest-title">How the expanded model was chosen</h3>
              <p>
                Every fold started from <strong>cycle + Sensor 3</strong>, the same terms as the Age + Sensor 3 model. Inside each training
                fold, forward selection then added two more sensors by training error alone.
              </p>
              {sameTerms ? (
                <p className="selected">
                  All five folds added <strong>{added.join(" and ")}</strong>.
                </p>
              ) : (
                terms && <p className="selected">Folds chose: {terms}.</p>
              )}
              <p className="hint">The export holds pooled CV scores only, so there is no engine-by-engine comparison for this cohort.</p>
            </>
          )}
        </article>
      </div>
    </section>
  );
}
