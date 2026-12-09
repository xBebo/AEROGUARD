// English and Arabic text for the home page (explorer, fleet results, method dialog).
// Values with markup are functions returning JSX; everything else is plain text.
import type { ReactNode } from "react";
import type { ModelKey, SensorKey } from "@/lib/fleet";
import type { SiteLanguage } from "@/lib/lang";

type Cohort = "all_test_endpoints" | "actual_rul_50_or_less" | "training_cv_pooled";

const en = {
  models: { age: "Age only", age_sensor_3: "Age + Sensor 3", expanded: "Expanded" } as Record<ModelKey, string>,
  formulas: { age: "cycle", age_sensor_3: "cycle + Sensor 3", expanded: "cycle + Sensors 3, 11, 4" } as Record<ModelKey, string>,
  sensors: { sensor_3: "Sensor 3", sensor_11: "Sensor 11", sensor_4: "Sensor 4" } as Record<SensorKey, string>,

  // Page shell
  fleetLink: "Fleet results",
  loading: "Loading 100 recorded test engines…",
  loadErrorTitle: "The engine records could not be loaded",
  loadErrorHelp: (code: (s: string) => ReactNode) => (
    <>
      Run {code("npm run data:sync")} in the {code("web")} folder to copy the R exports from {code("explorer_data/")}, then retry. If the exports
      themselves are missing, run {code("export_explorer_data.R")} and {code("export_cv_scores.R")} from the project root first.
    </>
  ),
  retry: "Retry",
  footer:
    "AEROGUARD · Modern Regression project. Data: NASA C-MAPSS FD001 recorded simulations. All model estimates come from R; this page only displays them. Engine drawing illustrative.",

  // Intro and picker
  eyebrow: "FD001 official test engines · recorded simulations",
  title: "How much life did this engine have left?",
  lede: () => (
    <>
      Replay a simulated turbofan’s recorded cycles, compare three regression estimates of its remaining useful life, then reveal the official
      answer. Life is counted in <strong>operating cycles</strong>.
    </>
  ),
  testEngine: "Test engine",
  prevEngine: "Previous engine",
  nextEngine: "Next engine",
  engineOption: (id: number, n: number) => `Engine ${id} · ${n} cycles`,
  explore: (id: number) => `Explore engine ${id}`,
  recordedCycles: "recorded cycles",
  recordEnds: "Record ends before failure",
  hiddenUntil: "Actual RUL hidden until the last cycle",

  // Transport
  replayControls: "Replay controls",
  engine: (id: number) => `Engine ${id}`,
  cycle: "Cycle",
  of: (n: number) => `of ${n}`,
  lastCycle: "Last recorded cycle",
  replaying: "Replaying",
  paused: "Paused",
  rangeLabel: (n: number) => `Recorded cycle, 1 to ${n}`,
  rangeValue: (c: number, n: number) => `Cycle ${c} of ${n}`,
  firstCycle: "First cycle",
  prevCycle: "Previous cycle",
  nextCycle: "Next cycle",
  pauseReplay: "Pause replay",
  replayFrom1: "Replay from cycle 1",
  playReplay: "Play replay",
  pause: "Pause",
  replay: "Replay",
  play: "Play",
  jumpLast: "Jump to last recorded cycle",
  end: "End",

  // Model scale
  estimatesTitle: "Estimated remaining life",
  estimatesSub: (c: number) => `At cycle ${c}, in remaining operating cycles. Point estimates, not failure probabilities.`,
  scaleLabel: (c: number) => `Model estimates at cycle ${c}`,
  actual: (n: number) => `Actual ${n}`,
  cycles: "cycles",
  closest: "Closest",
  reveal: "Reveal actual RUL",
  hintEnd: (c: number) => `Cycle ${c} is the last recorded cycle. The official remaining life is known here.`,
  hintWait: (n: number) => `Available at the final observed cycle (${n}). The official RUL is published only for that cycle.`,
  outcomeTruth: (id: number, actual: ReactNode, c: number) => (
    <>
      Engine {id} actually had {actual} cycles left after cycle {c}.
    </>
  ),
  sensorsHelp: "Did adding sensors help this engine?",
  toFleet: "How did the models perform across all engines?",
  error: (e: number) => {
    if (e === 0) return "matched exactly";
    const dir = e > 0 ? "overestimated" : "underestimated";
    const size = Math.abs(e);
    return size < 0.05 ? `${dir} by less than 0.1 cycles` : `${dir} by ${size.toFixed(1)} cycles`;
  },
  closestOf: (names: string[]) =>
    names.length === 3 ? "Three-way tie: all models were equally close" : names.length === 2 ? `Tie: ${names[0]} and ${names[1]} were equally close` : `${names[0]} was closest`,
  verdict: {
    same: ["No difference", "All three models were the same distance from the actual RUL."],
    yes: ["Yes", "Both sensor models landed closer to the actual RUL than age alone."],
    no: ["No", "For this engine, adding sensors did not bring the estimate closer than age alone."],
    s3: ["Partly", "Sensor 3 alone helped, but the expanded model did not beat age alone."],
    exp: ["Partly", "The expanded model helped, but Sensor 3 alone did not beat age alone."],
  } as Record<"same" | "yes" | "no" | "s3" | "exp", [string, string]>,

  // Engine drawing and instrument
  drawingTitle: "Illustrative two-spool turbofan cross-section with fan, compressors, combustor, turbines and exhaust",
  modules: ["Fan", "LPC", "HPC", "Combustor", "HPT", "LPT", "Exhaust"],
  tagLabel: (name: string, v: string) => `${name}: ${v} at the selected cycle. Show this instrument.`,
  drawingCaption: (id: number) => `Engine ${id}, drawn as an illustrative turbofan. Sensor tag positions are illustrative, not documented locations. See Method.`,
  instrument: "Instrument",
  sensorLegend: "Sensor shown in the trace",
  traceAt: (name: string, c: number) => `${name} at cycle ${c}`,
  traceRange: (seen: number, n: number, lo: string, hi: string) =>
    `Observed so far (${seen} of ${n} cycles): ${lo} to ${hi}. Raw sensor value; units not stated in the dataset readme.`,
  cycle1: "Cycle 1",
  recordedCycle: "Recorded cycle",
  showTable: (n: number) => `Show observed values as a table (${n} cycles)`,
  tableCaption: (name: string, id: number, c: number) => `${name} and model estimates for Engine ${id}, cycles 1 to ${c}`,
  modelCycles: (name: string) => `${name}, cycles`,

  // Fleet results
  fleetEyebrow: "Fleet evidence",
  cohort: "Cohort",
  cohorts: {
    all_test_endpoints: (n: number) => `All ${n} test engines`,
    actual_rul_50_or_less: (n: number) => `Actual RUL ≤ 50 cycles (${n} engines)`,
    training_cv_pooled: (n: number) => `${n} training engines`,
  } as Record<Cohort, (n: number) => string>,
  officialBadge: "Official test",
  cvBadge: "Training CV",
  officialTitle: "Official test set",
  cvTitle: "Training cross-validation",
  officialBody: "One scored observation per engine: its last recorded cycle, compared with the official RUL. Predictions bounded at zero, as in R.",
  cvBody:
    "Grouped 5-fold CV on run-to-failure training engines, one held-out checkpoint each. This is not the official test, and the R script applies no zero bound here.",
  metrics: {
    MAE: ["MAE", "Mean absolute error: the typical miss in cycles, ignoring direction. Lower is better."],
    RMSE: ["RMSE", "Root mean squared error: like MAE, but large misses count more. Lower is better."],
    bias: ["Signed bias", "Mean of prediction minus actual. Positive means the model said more life remained than really did."],
  } as Record<"MAE" | "RMSE" | "bias", [string, string]>,
  unitCycles: " cycles",
  overall: (exp: ReactNode, age: ReactNode, diff: string) => (
    <>
      <strong>Overall.</strong> In this cohort the expanded model’s MAE is {exp} cycles, against {age} for age alone. That is {diff} cycles lower on
      average.
    </>
  ),
  limitNear: (bias: ReactNode, engines: number, rounded: number) => (
    <>
      <strong>Limitation.</strong> Close to failure, the expanded model’s signed bias is {bias} cycles across {engines} engines. On average it said
      about {rounded} more cycles remained than actually did. That is the optimistic direction, and it shows up where remaining life is shortest.
    </>
  ),
  limitAll: (allPositive: boolean, official: boolean) => (
    <>
      <strong>Limitation.</strong>{" "}
      {allPositive
        ? "All three models have positive bias, so on average they overestimate remaining life."
        : "Signed bias shows whether a model tends to over- or underestimate."}{" "}
      {official ? "Switch to" : "On the official test, see"} <em>Actual RUL ≤ 50</em> to see how large that gets for engines near the end of their life.
    </>
  ),
  selection: (text: string) => (
    <>
      <strong>Model selection.</strong> In CV, the expanded model’s two extra sensors were re-chosen inside each fold. {text}
    </>
  ),
  foldsChose: (terms: string) => `Folds chose: ${terms}.`,
  everyFold: (terms: string) => `Every fold chose ${terms}.`,
  closestTitle: "Closest model at each engine’s endpoint",
  closestDef: "Count of engines where each model had the smallest absolute error, compared at full precision.",
  ties: "Ties",
  closestTotal: (n: number) => `Total ${n} engines. Even the best model is not closest for every engine.`,
  sensorWord: "Sensor ",

  // Method dialog
  method: "Method",
  methodEyebrow: "Methodology",
  methodTitle: "How the experiment works",
  close: "Close",
  closeLabel: "Close methodology",
  methodSections: (sameSet: string | null): [string, ReactNode][] => [
    [
      "Research question",
      <p key="q">
        Do sensor readings improve estimates of an engine’s remaining useful life (RUL) beyond what its age in operating cycles already tells us? RUL
        is the number of further operating cycles before failure.
      </p>,
    ],
    [
      "Data",
      <p key="d">
        NASA C-MAPSS subset FD001: recorded simulations of one engine type, one operating condition and one fault mode (HPC degradation). The{" "}
        <strong>100 training engines run until failure</strong>, so their RUL is known at every cycle. The <strong>100 test engines stop some time before failure</strong>. For
        each one, the official file gives a single number: the RUL after its last recorded cycle. These are simulations, not aircraft, and nothing here
        is live.
      </p>,
    ],
    [
      "Three linear models",
      <>
        <p>Each model is fitted by ordinary least squares on the training engines:</p>
        <ul>
          <li>
            <strong>Age only</strong>: RUL ~ cycle. This is the baseline.
          </li>
          <li>
            <strong>Age + Sensor 3</strong>: <bdi dir="ltr">RUL ~ cycle + sensor 3</bdi>
          </li>
          <li>
            <strong>Expanded</strong>: RUL ~ cycle + sensor 3 + sensor 11 + sensor 4
          </li>
        </ul>
        <p>
          Before scoring, predictions below zero are set to zero, because remaining life cannot be negative. This lower bound was fixed in advance and
          applies to all three models. All predictions in this app are computed in R. The page only displays them.
        </p>
      </>,
    ],
    [
      "Why whole engines were held out in cross-validation",
      <p key="cv">
        Cycles from the same engine are strongly related. If some of an engine’s cycles were used for fitting and others for checking, the model would
        partly be checked on an engine it had already seen, and its error would look too good. Five-fold CV therefore assigns <strong>whole training engines</strong> to
        folds (20 per fold) and scores one random pre-failure checkpoint per held-out engine. Inside each fold, the expanded model’s two extra sensors
        were re-selected by forward selection.
        {sameSet && ` Every fold arrived at the same set: ${sameSet}.`}
      </p>,
    ],
    [
      "Why the official test scores one observation per engine",
      <p key="one">
        The official answer exists only at each test engine’s last recorded cycle. Scoring every cycle would reuse that one label many times and give
        engines with long records more weight. The test scores therefore use exactly one prediction per engine, at its endpoint. That is also why the
        explorer keeps the actual RUL hidden until the final observed cycle.
      </p>,
    ],
    [
      "Reading the errors",
      <p key="err">
        Error = prediction − actual, in cycles. <strong>Positive means overestimated</strong>: the model said more life remained than really did. MAE
        averages the size of the misses, RMSE penalises large misses more, and signed bias averages the direction.
      </p>,
    ],
    [
      "About the sensor labels",
      <p key="lbl">
        The dataset readme names the columns only “sensor measurement 1–21”. The bundled paper (Saxena et al., 2008, Table 2) lists 21 outputs.{" "}
        <em>If</em> the columns follow that table’s order, Sensor 3 is T30 (total temperature at HPC outlet), Sensor 4 is T50 (total temperature at LPT
        outlet), and Sensor 11 is Ps30 (static pressure at HPC outlet). The readme does not confirm that mapping, so the app keeps the sensor numbers,
        shows no units, and treats the tag positions on the drawing as illustrative.
      </p>,
    ],
    [
      "What this does not show",
      <p key="not">
        The app shows no confidence intervals, failure probabilities, safety thresholds or maintenance advice, because none were estimated. The engine
        drawing is illustrative.
      </p>,
    ],
  ],
};

export type HomeStrings = typeof en;

const ar: HomeStrings = {
  models: { age: "العمر فقط", age_sensor_3: "العمر + حساس 3", expanded: "الموسّع" },
  formulas: { age: "الدورة", age_sensor_3: "الدورة + حساس 3", expanded: "الدورة + حساسات 3 و11 و4" },
  sensors: { sensor_3: "حساس 3", sensor_11: "حساس 11", sensor_4: "حساس 4" },

  fleetLink: "نتائج الأسطول",
  loading: "بنحمّل سجلات 100 محرك اختبار…",
  loadErrorTitle: "معرفناش نحمّل سجلات المحركات",
  loadErrorHelp: (code) => (
    <>
      شغّل {code("npm run data:sync")} جوه فولدر {code("web")} عشان ينسخ ملفات R من {code("explorer_data/")}، وبعدين جرّب تاني. ولو الملفات نفسها
      مش موجودة، شغّل {code("export_explorer_data.R")} و{code("export_cv_scores.R")} من فولدر المشروع الأول.
    </>
  ),
  retry: "جرّب تاني",
  footer:
    "AEROGUARD · مشروع الانحدار الحديث. البيانات: محاكاة مسجّلة من NASA C-MAPSS FD001. كل تقديرات الموديلات محسوبة في R، والصفحة دي بتعرضها بس. رسمة المحرك توضيحية.",

  eyebrow: "محركات الاختبار الرسمية FD001 · محاكاة مسجّلة",
  title: "المحرك ده كان فاضل له قد إيه من عمره؟",
  lede: () => (
    <>
      اعرض الدورات المسجّلة لمحرك توربوفان متحاكي، وقارن تلات تقديرات انحدار لعمره المتبقي، وبعدين اكشف الإجابة الرسمية. العمر بيتحسب بـ
      <strong>دورات التشغيل</strong>.
    </>
  ),
  testEngine: "محرك الاختبار",
  prevEngine: "المحرك اللي قبله",
  nextEngine: "المحرك اللي بعده",
  engineOption: (id, n) => `محرك ${id} · ${n} دورة`,
  explore: (id) => `استكشف محرك ${id}`,
  recordedCycles: "دورة مسجّلة",
  recordEnds: "التسجيل بيخلص قبل العطل",
  hiddenUntil: "العمر الحقيقي مستخبي لحد آخر دورة",

  replayControls: "أزرار الإعادة",
  engine: (id) => `محرك ${id}`,
  cycle: "دورة",
  of: (n) => `من ${n}`,
  lastCycle: "آخر دورة مسجّلة",
  replaying: "بيتعاد",
  paused: "واقف",
  rangeLabel: (n) => `الدورة المسجّلة، من 1 لـ ${n}`,
  rangeValue: (c, n) => `دورة ${c} من ${n}`,
  firstCycle: "أول دورة",
  prevCycle: "الدورة اللي قبلها",
  nextCycle: "الدورة اللي بعدها",
  pauseReplay: "وقّف الإعادة",
  replayFrom1: "أعد من الدورة 1",
  playReplay: "شغّل الإعادة",
  pause: "إيقاف",
  replay: "إعادة",
  play: "تشغيل",
  jumpLast: "روح لآخر دورة مسجّلة",
  end: "النهاية",

  estimatesTitle: "العمر المتبقي المتوقع",
  estimatesSub: (c) => `عند الدورة ${c}، بعدد دورات التشغيل الباقية. تقديرات بنقطة واحدة، مش احتمالات عطل.`,
  scaleLabel: (c) => `تقديرات الموديلات عند الدورة ${c}`,
  actual: (n) => `الحقيقي ${n}`,
  cycles: "دورة",
  closest: "الأقرب",
  reveal: "اكشف العمر الحقيقي",
  hintEnd: (c) => `الدورة ${c} هي آخر دورة مسجّلة. العمر المتبقي الرسمي معروف هنا.`,
  hintWait: (n) => `متاح عند آخر دورة مسجّلة (${n}). العمر الرسمي منشور للدورة دي بس.`,
  outcomeTruth: (id, actual, c) => (
    <>
      محرك {id} كان فاضل له فعلاً {actual} دورة بعد الدورة {c}.
    </>
  ),
  sensorsHelp: "هل إضافة الحساسات ساعدت في المحرك ده؟",
  toFleet: "الموديلات عملت إيه على كل المحركات؟",
  error: (e) => {
    if (e === 0) return "مظبوط بالظبط";
    const dir = e > 0 ? "زوّد" : "قلّل";
    const size = Math.abs(e);
    return size < 0.05 ? `${dir} بأقل من 0.1 دورة` : `${dir} بـ ${size.toFixed(1)} دورة`;
  },
  closestOf: (names) =>
    names.length === 3 ? "تعادل تلاتي: كل الموديلات كانت قريبة بنفس الدرجة" : names.length === 2 ? `تعادل: ${names[0]} و${names[1]} كانوا قريبين بنفس الدرجة` : `${names[0]} كان الأقرب`,
  verdict: {
    same: ["مفيش فرق", "التلات موديلات كانوا على نفس البعد من العمر الحقيقي."],
    yes: ["أيوه", "موديلين الحساسات الاتنين جم أقرب للعمر الحقيقي من العمر لوحده."],
    no: ["لأ", "في المحرك ده، إضافة الحساسات مقرّبتش التقدير أكتر من العمر لوحده."],
    s3: ["جزئياً", "حساس 3 لوحده ساعد، بس الموديل الموسّع مغلبش العمر لوحده."],
    exp: ["جزئياً", "الموديل الموسّع ساعد، بس حساس 3 لوحده مغلبش العمر لوحده."],
  },

  drawingTitle: "مقطع توضيحي لمحرك توربوفان بعمودين فيه المروحة والضواغط وغرفة الاحتراق والتربينات والعادم",
  modules: ["المروحة", "LPC", "HPC", "الاحتراق", "HPT", "LPT", "العادم"],
  tagLabel: (name, v) => `${name}: ${v} عند الدورة المختارة. اعرض الحساس ده.`,
  drawingCaption: (id) => `محرك ${id}، مرسوم كتوربوفان توضيحي. أماكن الحساسات توضيحية ومش أماكن موثّقة. شوف المنهجية.`,
  instrument: "الحساس",
  sensorLegend: "الحساس المعروض في المنحنى",
  traceAt: (name, c) => `${name} عند الدورة ${c}`,
  traceRange: (seen, n, lo, hi) => `اللي اتسجّل لحد دلوقتي (${seen} من ${n} دورة): من ${lo} لـ ${hi}. قراءة خام؛ ملف البيانات مش بيذكر الوحدات.`,
  cycle1: "دورة 1",
  recordedCycle: "الدورة المسجّلة",
  showTable: (n) => `اعرض القراءات في جدول (${n} دورة)`,
  tableCaption: (name, id, c) => `${name} وتقديرات الموديلات لمحرك ${id}، الدورات من 1 لـ ${c}`,
  modelCycles: (name) => `${name}، دورات`,

  fleetEyebrow: "دليل الأسطول",
  cohort: "المجموعة",
  cohorts: {
    all_test_endpoints: (n) => `كل محركات الاختبار (${n})`,
    actual_rul_50_or_less: (n) => `العمر الحقيقي ≤ 50 دورة (${n} محرك)`,
    training_cv_pooled: (n) => `${n} محرك تدريب`,
  },
  officialBadge: "الاختبار الرسمي",
  cvBadge: "تحقق التدريب",
  officialTitle: "مجموعة الاختبار الرسمية",
  cvTitle: "التحقق المتقاطع على التدريب",
  officialBody: "قراءة واحدة بتتقيّم لكل محرك: آخر دورة مسجّلة له، بتتقارن بالعمر الرسمي. التقديرات أقل حد لها صفر، زي R.",
  cvBody: "تحقق متقاطع 5 أجزاء متجمّع بالمحرك على محركات تدريب اشتغلت لحد العطل، ونقطة اختبار واحدة لكل محرك. ده مش الاختبار الرسمي، وسكريبت R مش بيحط حد الصفر هنا.",
  metrics: {
    MAE: ["MAE", "متوسط الخطأ المطلق: الغلطة المعتادة بالدورات من غير اتجاه. الأقل أحسن."],
    RMSE: ["RMSE", "جذر متوسط مربع الخطأ: زي MAE بس الغلطات الكبيرة بتتحسب أكتر. الأقل أحسن."],
    bias: ["الانحياز", "متوسط التقدير ناقص الحقيقي. الموجب معناه إن الموديل قال إن العمر الباقي أكتر من الحقيقة."],
  },
  unitCycles: " دورة",
  overall: (exp, age, diff) => (
    <>
      <strong>بشكل عام.</strong> في المجموعة دي الـ MAE بتاع الموديل الموسّع {exp} دورة، قصاد {age} للعمر لوحده. يعني أقل بـ {diff} دورة في المتوسط.
    </>
  ),
  limitNear: (bias, engines, rounded) => (
    <>
      <strong>نقطة ضعف.</strong> قريب من العطل، انحياز الموديل الموسّع {bias} دورة على {engines} محرك. يعني في المتوسط قال إن فاضل حوالي {rounded} دورة
      زيادة عن الحقيقة. ده الاتجاه المتفائل، وبيظهر بالظبط في المكان اللي العمر الباقي فيه أقصر.
    </>
  ),
  limitAll: (allPositive, official) => (
    <>
      <strong>نقطة ضعف.</strong>{" "}
      {allPositive ? "التلات موديلات انحيازهم موجب، يعني في المتوسط بيزوّدوا العمر الباقي." : "الانحياز بيوضح الموديل بيميل يزوّد ولا يقلّل."}{" "}
      {official ? "اختار" : "في الاختبار الرسمي، شوف"} <em>العمر الحقيقي ≤ 50</em> عشان تشوف بيكبر قد إيه في المحركات القريبة من آخر عمرها.
    </>
  ),
  selection: (text) => (
    <>
      <strong>اختيار الموديل.</strong> في التحقق المتقاطع، الحساسين الزيادة بتوع الموديل الموسّع اتختاروا من جديد جوه كل جزء. {text}
    </>
  ),
  foldsChose: (terms) => `الأجزاء اختارت: ${terms}.`,
  everyFold: (terms) => `كل الأجزاء اختارت ${terms}.`,
  closestTitle: "الموديل الأقرب عند آخر دورة لكل محرك",
  closestDef: "عدد المحركات اللي كل موديل كان عنده فيها أقل خطأ مطلق، بالدقة الكاملة.",
  ties: "تعادل",
  closestTotal: (n) => `الإجمالي ${n} محرك. حتى أحسن موديل مش الأقرب في كل محرك.`,
  sensorWord: "حساس ",

  method: "المنهجية",
  methodEyebrow: "المنهجية",
  methodTitle: "التجربة شغالة إزاي",
  close: "إغلاق",
  closeLabel: "اقفل المنهجية",
  methodSections: (sameSet) => [
    [
      "سؤال البحث",
      <p key="q">
        هل قراءات الحساسات بتحسّن تقدير العمر المتبقي للمحرك (RUL) أكتر من اللي عمره بدورات التشغيل بيقوله لوحده؟ الـ RUL هو عدد دورات التشغيل
        الباقية قبل العطل.
      </p>,
    ],
    [
      "البيانات",
      <p key="d">
        جزء FD001 من NASA C-MAPSS: محاكاة مسجّلة لنوع محرك واحد، وظرف تشغيل واحد، ونوع عطل واحد (تآكل الـ HPC).{" "}
        <strong>الـ 100 محرك بتوع التدريب بيشتغلوا لحد العطل</strong>، فعمرهم المتبقي معروف عند كل دورة. و<strong>الـ 100 محرك بتوع الاختبار بيقفوا قبل العطل بفترة</strong>.
        لكل واحد فيهم، الملف الرسمي بيدي رقم واحد: العمر المتبقي بعد آخر دورة مسجّلة. دي محاكاة مش طيارات، ومفيش حاجة هنا لايف.
      </p>,
    ],
    [
      "تلات موديلات خطية",
      <>
        <p>كل موديل اتدرّب بطريقة المربعات الصغرى العادية على محركات التدريب:</p>
        <ul>
          <li>
            <strong>العمر فقط</strong>: <bdi dir="ltr">RUL ~ cycle</bdi>. ده خط الأساس.
          </li>
          <li>
            <strong>العمر + حساس 3</strong>: <bdi dir="ltr">RUL ~ cycle + sensor 3</bdi>
          </li>
          <li>
            <strong>الموسّع</strong>: <bdi dir="ltr">RUL ~ cycle + sensor 3 + sensor 11 + sensor 4</bdi>
          </li>
        </ul>
        <p>
          قبل التقييم، أي تقدير أقل من صفر بيتحط صفر، لأن العمر الباقي مينفعش يبقى سالب. الحد ده اتحدد من الأول وبيتطبّق على التلات موديلات. كل
          التقديرات في الموقع ده محسوبة في R، والصفحة بتعرضها بس.
        </p>
      </>,
    ],
    [
      "ليه سبنا محركات كاملة برّه في التحقق المتقاطع",
      <p key="cv">
        دورات المحرك الواحد مرتبطة ببعض جداً. لو استخدمنا شوية دورات من محرك في التدريب وشوية في الاختبار، الموديل هيتختبر جزئياً على محرك شافه قبل
        كده، وخطؤه هيبان أحسن من الحقيقة. عشان كده التحقق المتقاطع بـ 5 أجزاء بيوزّع <strong>محركات تدريب كاملة</strong> على الأجزاء (20 في كل جزء) وبيقيّم
        نقطة عشوائية واحدة قبل العطل لكل محرك متساب برّه. وجوه كل جزء، الحساسين الزيادة بتوع الموديل الموسّع اتختاروا من جديد بالاختيار الأمامي.
        {sameSet && ` وكل الأجزاء وصلت لنفس المجموعة: ${sameSet}.`}
      </p>,
    ],
    [
      "ليه الاختبار الرسمي بيقيّم قراءة واحدة لكل محرك",
      <p key="one">
        الإجابة الرسمية موجودة بس عند آخر دورة مسجّلة لكل محرك اختبار. لو قيّمنا كل الدورات هنستخدم نفس الإجابة مرات كتير، والمحركات اللي تسجيلها طويل
        هتاخد وزن أكبر. عشان كده درجات الاختبار بتستخدم تقدير واحد بالظبط لكل محرك، عند آخر دورة. وده كمان السبب إن المستكشف بيخبّي العمر الحقيقي لحد
        آخر دورة.
      </p>,
    ],
    [
      "إزاي تقرا الأخطاء",
      <p key="err">
        الخطأ = التقدير − الحقيقي، بالدورات. <strong>الموجب معناه إنه زوّد</strong>: الموديل قال إن العمر الباقي أكتر من الحقيقة. الـ MAE بيحسب متوسط حجم
        الغلطات، والـ RMSE بيعاقب الغلطات الكبيرة أكتر، والانحياز بيحسب متوسط الاتجاه.
      </p>,
    ],
    [
      "عن أسماء الحساسات",
      <p key="lbl">
        ملف البيانات بيسمّي الأعمدة &quot;sensor measurement 1–21&quot; بس. والورقة المرفقة (Saxena وزملاؤه، 2008، جدول 2) فيها 21 مخرج.{" "}
        <em>لو</em> الأعمدة ماشية بترتيب الجدول، يبقى حساس 3 هو T30 (حرارة خروج الـ HPC)، وحساس 4 هو T50 (حرارة خروج الـ LPT)، وحساس 11 هو Ps30
        (الضغط الاستاتيكي عند خروج الـ HPC). الملف مش بيأكد الربط ده، فالموقع بيحتفظ بأرقام الحساسات، ومش بيعرض وحدات، وأماكن الحساسات على الرسمة
        توضيحية.
      </p>,
    ],
    [
      "اللي الموقع ده مش بيعرضه",
      <p key="not">
        الموقع مش بيعرض فترات ثقة، ولا احتمالات عطل، ولا حدود أمان، ولا نصايح صيانة، لأن مفيش حاجة منهم اتقدّرت. ورسمة المحرك توضيحية.
      </p>,
    ],
  ],
};

export const HOME_STRINGS: Record<SiteLanguage, HomeStrings> = { en, ar };
