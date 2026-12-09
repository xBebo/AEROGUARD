"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { planner, safeThreshold } from "@/lib/dashboard";
import type { ModelKey } from "@/lib/fleet";
import { loadFleetData, type FleetData } from "@/lib/load";
import { ErrorStrips, Parity, Scorecard } from "./Accuracy";
import { EngineDetail } from "./EngineDetail";
import { FleetReplay } from "./FleetReplay";
import { LiveAircraft } from "./LiveAircraft";
import { STRINGS, type Lang, type Strings } from "./i18n";
import { Planner } from "./Planner";
import { signed } from "./chart";

const REPLAY_SECONDS = 14;

export function Dashboard() {
  const [lang, setLang] = useState<Lang>("en");
  const [data, setData] = useState<FleetData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const t = STRINGS[lang];

  useEffect(() => {
    let live = true;
    loadFleetData().then(
      (d) => live && setData(d),
      (e: unknown) => live && setError(e instanceof Error ? e.message : String(e)),
    );
    return () => {
      live = false;
    };
  }, []);

  return (
    <div className="dash" dir={t.dir} lang={lang}>
      <header className="dash-top">
        <Link className="wordmark" href="/">
          <span className="wordmark-name">AEROGUARD</span>
          <span className="wordmark-sub">Remaining useful life · FD001</span>
        </Link>
        <nav aria-label="Pages">
          <Link href="/">{t.navHome}</Link>
          <Link href="/dashboard" aria-current="page">
            {t.navDash}
          </Link>
          <Link href="/lab">{t.navLab}</Link>
        </nav>
        <div className="seg lang" role="group" aria-label="Language">
          <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
            EN
          </button>
          <button type="button" aria-pressed={lang === "ar"} onClick={() => setLang("ar")}>
            ع
          </button>
        </div>
      </header>
      <div className="dash-title">
        <h1>{t.title}</h1>
        <p>{t.subtitle}</p>
      </div>
      {error && (
        <p className="status status-error" role="alert">
          {error}
        </p>
      )}
      {!data && !error && (
        <p className="status" role="status">
          {t.loading}
        </p>
      )}
      {data && <Board t={t} data={data} />}
      <footer className="colophon">
        <p>{t.source}</p>
      </footer>
    </div>
  );
}

function Board({ t, data }: { t: Strings; data: FleetData }) {
  const { engines, test, cv } = data;
  const [model, setModel] = useState<ModelKey>("expanded");
  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState(81);
  const [threshold, setThreshold] = useState(30);
  const [due, setDue] = useState(30);

  const start = useRef({ at: 0, from: 0 });

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const step = (now: number) => {
      const next = Math.min(1, start.current.from + (now - start.current.at) / 1000 / REPLAY_SECONDS);
      setProgress(next);
      if (next >= 1) setPlaying(false);
      else raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const play = (on: boolean) => {
    const from = on && progress >= 1 ? 0 : progress;
    start.current = { at: performance.now(), from };
    setProgress(from);
    setPlaying(on);
  };

  const engine = engines.find((e) => e.id === selected) ?? engines[0]!;
  const testAll = test.filter((r) => r.scope === "all_test_endpoints");
  const score = (m: ModelKey) => testAll.find((r) => r.model === m)!;
  const findings = useMemo(() => {
    const safeAge = planner(engines, "age", safeThreshold(engines, "age", 30), 30);
    const safeExp = planner(engines, "expanded", safeThreshold(engines, "expanded", 30), 30);
    return {
      maeAge: score("age").MAE.toFixed(1),
      maeExp: score("expanded").MAE.toFixed(1),
      bias: Math.round(testAll.reduce((a, r) => a + r.bias, 0) / testAll.length).toString(),
      t: 30,
      due: engines.filter((e) => e.actualRul <= 30).length,
      missAge: planner(engines, "age", 30, 30).missed,
      missExp: planner(engines, "expanded", 30, 30).missed,
      wasteAge: Math.round(safeAge.wastedLife),
      wasteExp: Math.round(safeExp.wastedLife),
      saving: Math.round((1 - safeExp.wastedLife / safeAge.wastedLife) * 100),
    };
    // score/testAll derive from `test`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engines, test]);
  const improvement = Math.round((1 - score("expanded").MAE / score("age").MAE) * 100);

  return (
    <main className="dash-main">
      <section className="kpis" aria-label="Key figures">
        <Kpi label={t.kpiEngines} value={String(engines.length)} note={t.kpiEnginesNote} />
        <Kpi label={t.kpiBest} value={score("expanded").MAE.toFixed(1)} unit={t.cycles} note={t.kpiBestNote(improvement, t.models.age)} tone="good" />
        <Kpi label={t.kpiBias} value={signed(score("expanded").bias)} unit={t.cycles} note={t.kpiBiasNote} tone="warn" />
        <Kpi label={t.kpiDue} value={String(findings.due)} note={t.kpiDueNote} tone="crit" />
      </section>

      <LiveAircraft
        t={t}
        engine={engine}
        model={model}
        progress={progress}
        playing={playing}
        onPlay={() => play(!playing)}
        onInspect={() => document.getElementById("detail-h")?.scrollIntoView({ behavior: "smooth", block: "center" })}
      />

      <div className="dash-row two">
        <FleetReplay
          t={t}
          engines={engines}
          model={model}
          setModel={setModel}
          progress={progress}
          setProgress={setProgress}
          playing={playing}
          setPlaying={play}
          selected={selected}
          onSelect={setSelected}
        />
        <EngineDetail t={t} engine={engine} progress={progress} />
      </div>

      <Planner t={t} engines={engines} threshold={threshold} setThreshold={setThreshold} due={due} setDue={setDue} onSelect={setSelected} />

      <div className="dash-row two">
        <Parity t={t} engines={engines} selected={selected} onSelect={setSelected} />
        <ErrorStrips t={t} engines={engines} test={test} selected={selected} onSelect={setSelected} />
      </div>

      <div className="dash-row two">
        <Scorecard t={t} test={test} cv={cv} />
        <section className="card findings" aria-labelledby="find-h">
          <h2 id="find-h">{t.findingsTitle}</h2>
          <ol>
            {t.findings(findings).map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}

function Kpi({ label, value, unit, note, tone }: { label: string; value: string; unit?: string; note: string; tone?: "good" | "warn" | "crit" }) {
  return (
    <div className={`kpi${tone ? ` kpi-${tone}` : ""}`}>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">
        <bdi dir="ltr">{value}</bdi>
        {unit && <small>{unit}</small>}
      </span>
      <span className="kpi-note">{note}</span>
    </div>
  );
}
