"use client";

// 3D lab: procedural aircraft and engine plus a realistic engine model, all driven
// by the real R exports (expanded model RUL → health colour of the HPC).
import Link from "next/link";
import { useProgress } from "@react-three/drei";
import { useEffect, useMemo, useState } from "react";
import { DataError, MODELS, parseCycles, type Engine } from "@/lib/fleet";
import { Airliner } from "./three/aircraft/Airliner";
import { BusinessJet } from "./three/aircraft/BusinessJet";
import { CargoJet } from "./three/aircraft/CargoJet";
import type { AircraftProps } from "./three/aircraft/common";
import { FighterJet } from "./three/aircraft/FighterJet";
import { StealthBomber } from "./three/aircraft/StealthBomber";
import { rulToHealth } from "./three/parts";
import { Stage } from "./three/Stage";
import { REALISTIC_ENGINE, RealisticEngine, useFileExists } from "./three/RealisticEngine";
import { PARTS, Turbofan, type PartId } from "./three/Turbofan";

type View = "aircraft" | "engine" | "realistic";
const VIEWS: View[] = ["aircraft", "engine", "realistic"];

type AircraftKind = "airliner" | "bizjet" | "cargo" | "fighter" | "bomber";
const AIRCRAFT: { key: AircraftKind; Component: (p: AircraftProps) => React.ReactNode; camera: [number, number, number]; matches: boolean }[] = [
  { key: "airliner", Component: Airliner, camera: [-8.6, 2.9, 8.6], matches: true },
  { key: "bizjet", Component: BusinessJet, camera: [-6.8, 2.4, 6.8], matches: false },
  { key: "cargo", Component: CargoJet, camera: [-9.2, 3.4, 9.2], matches: false },
  { key: "fighter", Component: FighterJet, camera: [-8.4, 2.8, -7.4], matches: false },
  { key: "bomber", Component: StealthBomber, camera: [-8.6, 6.2, 9.6], matches: false },
];
type Lang = "en" | "ar";

const T = {
  en: {
    title: "3D lab",
    sub: "Aircraft, engine and a realistic engine model · driven by R exports",
    engine: "Engine",
    aircraft: "Aircraft",
    realistic: "Realistic engine",
    casing: "Casing",
    loadingModel: "Loading realistic engine",
    airliner: "Airliner",
    bizjet: "Business jet",
    cargo: "Cargo",
    fighter: "Fighter",
    bomber: "Stealth bomber",
    matches: "Engine type matches the data",
    displayOnly: "Display only",
    noteTitle: "About this aircraft",
    noteData: "Every number here comes from R, fitted on NASA C-MAPSS FD001: simulated runs of one engine type at one flight condition (sea level) with one fault (HPC degradation).",
    notes: {
      airliner: "C-MAPSS simulates a large commercial high-bypass turbofan (90,000 lbf thrust class). Twin-engine airliners use this kind of engine, so this is the aircraft the R models actually describe.",
      bizjet: "Shown for illustration. Business jets use much smaller turbofans than the engine C-MAPSS simulates, so the R results do not carry over directly.",
      cargo: "Shown for illustration. The glowing ring shows R's estimate on one of the four engines. C-MAPSS models a single engine, not a four-engine installation or a cargo flight profile.",
      bomber: "Shown for illustration. A flying-wing stealth bomber in the style of the B-2: four non-afterburning engines buried inside the wing, breathing through intakes on top. C-MAPSS simulates an under-wing commercial turbofan, so the exhaust glow only reuses R's estimate to show the dashboard.",
      fighter: "Shown for illustration. Fighters use low-bypass afterburning turbofans, which C-MAPSS does not simulate. The nozzle ring reuses R's estimate only to show how the dashboard would look.",
    },
    data: "R data",
    testEngine: "Test engine",
    cycle: "Cycle",
    of: "of",
    play: "Play",
    pause: "Pause",
    rul: "Estimated RUL (R)",
    actual: "Official RUL at last cycle",
    health: "HPC health",
    cycles: "cycles",
    view: "View",
    cutaway: "Cutaway",
    exploded: "Exploded",
    labels: "Labels",
    throttle: "Spool speed",
    parts: "Parts",
    hint: "Click the glowing engine to inspect it",
    pending: "Realistic engine model missing",
    pendingBody: "Download “turbofan-engine-cutaway” from Sketchfab as glTF Binary (.glb) and save it as:",
    loading: "Loading R exports…",
    source: "Source: explorer_data/fd001_test_cycles.csv (exported by R)",
  },
  ar: {
    title: "معمل الـ 3D",
    sub: "الطيارة والمحرك ومحرك واقعي · البيانات من R",
    engine: "المحرك",
    aircraft: "الطيارة",
    realistic: "المحرك الواقعي",
    casing: "الغلاف",
    loadingModel: "بنحمّل المحرك الواقعي",
    airliner: "طيارة ركاب",
    bizjet: "طيارة رجال أعمال",
    cargo: "طيارة شحن",
    fighter: "طيارة حربية",
    bomber: "قاذفة شبحية",
    matches: "نوع المحرك مطابق للداتا",
    displayOnly: "للعرض فقط",
    noteTitle: "عن الطيارة دي",
    noteData: "كل الأرقام هنا طالعة من R، والموديلات متدربة على داتا NASA C-MAPSS FD001: محاكاة لنوع محرك واحد، في ظرف طيران واحد (مستوى سطح البحر)، وبعطل واحد (تآكل الـ HPC).",
    notes: {
      airliner: "C-MAPSS بتحاكي محرك turbofan تجاري كبير بنسبة bypass عالية (فئة دفع 90,000 رطل). طيارات الركاب ذات المحركين بتستخدم النوع ده، فدي الطيارة اللي موديلات R بتوصفها فعلاً.",
      bizjet: "للتوضيح بس. طيارات رجال الأعمال محركاتها أصغر بكتير من المحرك اللي C-MAPSS بتحاكيه، فنتائج R مش بتنطبق عليها مباشرة.",
      cargo: "للتوضيح بس. الحلقة المضيئة بتعرض تقدير R على محرك واحد من الأربعة. C-MAPSS بتحاكي محرك واحد، مش طيارة بأربع محركات ولا طبيعة رحلات الشحن.",
      bomber: "للتوضيح بس. قاذفة جناح طائر على طراز الـ B-2: أربع محركات من غير afterburner مدفونة جوه الجناح وبتسحب الهوا من فتحات فوق. C-MAPSS بتحاكي محرك تجاري تحت الجناح، فتوهج العادم هنا بيستخدم تقدير R بس عشان نوري شكل الداشبورد.",
      fighter: "للتوضيح بس. الطيارات الحربية بتستخدم محركات low-bypass فيها afterburner، وده نوع C-MAPSS مش بتحاكيه. الحلقة عند العادم بتستخدم تقدير R بس عشان نوري شكل الداشبورد.",
    },
    data: "بيانات R",
    testEngine: "محرك الاختبار",
    cycle: "الدورة",
    of: "من",
    play: "تشغيل",
    pause: "إيقاف",
    rul: "العمر المتبقي المتوقع (R)",
    actual: "العمر الحقيقي عند آخر دورة",
    health: "حالة الـ HPC",
    cycles: "دورة",
    view: "العرض",
    cutaway: "مقطع",
    exploded: "مفكك",
    labels: "الأسماء",
    throttle: "سرعة الدوران",
    parts: "الأجزاء",
    hint: "اضغط على المحرك المضيء عشان تفحصه",
    pending: "ملف المحرك الواقعي مش موجود",
    pendingBody: "نزّل “turbofan-engine-cutaway” من Sketchfab بصيغة glTF Binary (.glb) واحفظه باسم:",
    loading: "بنحمّل بيانات R…",
    source: "المصدر: explorer_data/fd001_test_cycles.csv (طالع من R)",
  },
} as const;

export function Lab() {
  const [lang, setLang] = useState<Lang>("en");
  const t = T[lang];
  const [engines, setEngines] = useState<Engine[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>("aircraft");
  const [engineIndex, setEngineIndex] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [cutaway, setCutaway] = useState(true);
  const [exploded, setExploded] = useState(false);
  const [labels, setLabels] = useState(true);
  const [throttle, setThrottle] = useState(0.6);
  const [hover, setHover] = useState<PartId | null>(null);
  const [casing, setCasing] = useState(true);
  const [aircraft, setAircraft] = useState<AircraftKind>("airliner");
  const craft = AIRCRAFT.find((a) => a.key === aircraft)!;
  const realExists = useFileExists(REALISTIC_ENGINE.url);
  const { active: modelLoading, progress } = useProgress();

  useEffect(() => {
    let live = true;
    fetch("/data/fd001_test_cycles.csv")
      .then((r) => {
        if (!r.ok) throw new DataError(`Could not load /data/fd001_test_cycles.csv (HTTP ${r.status}).`);
        return r.text();
      })
      .then((text) => live && setEngines(parseCycles(text)))
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      live = false;
    };
  }, []);

  const engine = engines?.[engineIndex];
  const last = engine ? engine.cycles.length - 1 : 0;
  const record = engine?.cycles[Math.min(cycle, last)];
  const rul = record?.predictions.expanded ?? 150;
  const health = rulToHealth(rul);

  const pace = engine ? Math.min(140, Math.max(25, Math.round(7000 / engine.cycles.length))) : 100;
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setCycle((c) => {
        if (c >= last) {
          setPlaying(false);
          return c;
        }
        return c + 1;
      });
    }, pace);
    return () => window.clearInterval(id);
  }, [playing, last, pace]);

  const healthLabel = useMemo(() => {
    if (health > 0.6) return lang === "ar" ? "سليم" : "Healthy";
    if (health > 0.3) return lang === "ar" ? "تحت المراقبة" : "Monitor";
    return lang === "ar" ? "صيانة قريبة" : "Plan maintenance";
  }, [health, lang]);

  return (
    <div className="lab" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
      <header className="lab-head">
        <div>
          <span className="wordmark-name">AEROGUARD</span>
          <h1>{t.title}</h1>
          <p className="lab-sub">{t.sub}</p>
        </div>
        <div className="lab-head-actions">
          <div className="seg" role="group" aria-label="Language">
            <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>
            <button type="button" aria-pressed={lang === "ar"} onClick={() => setLang("ar")}>ع</button>
          </div>
          <Link className="lab-link" href="/">{lang === "ar" ? "الواجهة الحالية" : "Current explorer"}</Link>
        </div>
      </header>

      <div className="lab-grid">
        <section className="lab-stage">
          <div className="seg lab-tabs" role="tablist" aria-label={t.view}>
            {VIEWS.map((v) => (
              <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}>
                {t[v]}
              </button>
            ))}
          </div>

          <div className="lab-canvas">
            {view === "engine" && (
              <Stage camera={[3.6, 1.4, 5.2]} shadowY={-1.45}>
                <group rotation={[0, 0, -Math.PI / 2]}>
                  <Turbofan health={health} throttle={throttle} cutaway={cutaway} exploded={exploded} highlight={hover} onHover={setHover} showLabels={labels} lang={lang} />
                </group>
              </Stage>
            )}
            {view === "aircraft" && (
              <>
                <Stage key={aircraft} sky camera={craft.camera} minDistance={4} maxDistance={18}>
                  <craft.Component health={health} onEngineClick={() => setView("engine")} />
                </Stage>
                <div className="seg lab-picker" role="group" aria-label={t.aircraft}>
                  {AIRCRAFT.map((a) => (
                    <button key={a.key} type="button" aria-pressed={aircraft === a.key} onClick={() => setAircraft(a.key)}>
                      {t[a.key]}
                    </button>
                  ))}
                </div>
                <span className={craft.matches ? "lab-badge is-match" : "lab-badge"}>{craft.matches ? t.matches : t.displayOnly}</span>
                <p className="lab-hint">{t.hint}</p>
              </>
            )}
            {view === "realistic" && (
              <>
                {realExists === true && (
                  <Stage camera={[3.6, 1.4, 5.2]} shadowY={-1.25}>
                    <RealisticEngine health={health} throttle={throttle} exploded={exploded} showCasing={casing} highlight={hover} onHover={setHover} showLabels={labels} lang={lang} />
                  </Stage>
                )}
                {realExists === true && modelLoading && (
                  <div className="lab-loader" role="status">
                    <span>{t.loadingModel}</span>
                    <div className="lab-loader-bar"><span style={{ width: `${Math.round(progress)}%` }} /></div>
                    <span className="num">{Math.round(progress)}%</span>
                  </div>
                )}
                {realExists === false && (
                  <div className="lab-pending">
                    <h2>{t.pending}</h2>
                    <p>{t.pendingBody}</p>
                    <code>web/public/models/turbofan.glb</code>
                  </div>
                )}
                <a className="lab-credit" href={REALISTIC_ENGINE.href} target="_blank" rel="noreferrer">
                  {REALISTIC_ENGINE.credit}
                </a>
              </>
            )}

            {(view !== "realistic" || realExists) && (
              <div className="lab-hud" aria-live="polite">
                <span className="hud-dot" style={{ background: `hsl(${Math.round(health * 140)} 70% 55%)` }} />
                <span>{t.health}: <strong>{healthLabel}</strong></span>
                <span className="num">{rul.toFixed(1)} {t.cycles}</span>
              </div>
            )}
          </div>
        </section>

        <aside className="lab-side">
          <section className="card">
            <h2>{t.data}</h2>
            {error && <p className="lab-error" role="alert">{error}</p>}
            {!engines && !error && <p className="muted">{t.loading}</p>}
            {engines && engine && record && (
              <>
                <label className="field">
                  <span>{t.testEngine}</span>
                  <select
                    value={engineIndex}
                    onChange={(e) => {
                      setEngineIndex(Number(e.target.value));
                      setCycle(0);
                      setPlaying(false);
                    }}
                  >
                    {engines.map((e, i) => (
                      <option key={e.id} value={i}>
                        #{e.id} · {e.cycles.length} {t.cycles}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="field">
                  <span>
                    {t.cycle} <strong className="num">{record.cycle}</strong> {t.of} {engine.cycles.length}
                  </span>
                  <div className="row">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        if (!playing && cycle >= last) setCycle(0);
                        setPlaying((p) => !p);
                      }}
                    >
                      {playing ? t.pause : t.play}
                    </button>
                    <input type="range" min={0} max={last} value={Math.min(cycle, last)} onChange={(e) => (setPlaying(false), setCycle(Number(e.target.value)))} aria-label={t.cycle} />
                  </div>
                </div>
                <dl className="readout">
                  {MODELS.map((m) => (
                    <div key={m.key} className={m.key === "expanded" ? "is-main" : undefined}>
                      <dt>{m.label}</dt>
                      <dd className="num">{record.predictions[m.key].toFixed(1)}</dd>
                    </div>
                  ))}
                  {cycle >= last && (
                    <div className="is-actual">
                      <dt>{t.actual}</dt>
                      <dd className="num">{engine.actualRul}</dd>
                    </div>
                  )}
                </dl>
                <div className="healthbar" aria-hidden="true">
                  <span style={{ width: `${health * 100}%` }} />
                </div>
                <p className="fine">{t.source}</p>
              </>
            )}
          </section>

          {view === "aircraft" && (
            <section className={craft.matches ? "card note is-match" : "card note"}>
              <h2>{t.noteTitle}</h2>
              <p>{t.notes[aircraft]}</p>
              <p className="fine">{t.noteData}</p>
            </section>
          )}

          {view !== "aircraft" && (
            <section className="card">
              <h2>{t.view}</h2>
              <div className="toggles">
                {view === "engine" ? (
                  <label><input type="checkbox" checked={cutaway} onChange={(e) => setCutaway(e.target.checked)} /> {t.cutaway}</label>
                ) : (
                  <label><input type="checkbox" checked={casing} onChange={(e) => setCasing(e.target.checked)} /> {t.casing}</label>
                )}
                <label><input type="checkbox" checked={exploded} onChange={(e) => setExploded(e.target.checked)} /> {t.exploded}</label>
                <label><input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} /> {t.labels}</label>
              </div>
              <label className="field">
                <span>{t.throttle}</span>
                <input type="range" min={0} max={1} step={0.01} value={throttle} onChange={(e) => setThrottle(Number(e.target.value))} />
              </label>
              <h3>{t.parts}</h3>
              <ul className="partlist">
                {PARTS.map((p) => (
                  <li key={p.id} className={hover === p.id ? "is-on" : undefined} onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(null)}>
                    <strong>{lang === "ar" ? p.nameAr : p.name}</strong>
                    {p.id === "hpc" && <span className="tag">FD001</span>}
                    {hover === p.id && <p>{p.note}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
