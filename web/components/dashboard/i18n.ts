import type { ModelKey } from "@/lib/fleet";
import type { Band } from "@/lib/dashboard";

export interface Narration {
  band: Band;
  flight: number;
  flights: number;
  rul: string;
  model: string;
  t30: string;
  actual: number | null;
  error: string | null;
}

export type Lang = "en" | "ar";

const en = {
  dir: "ltr" as const,
  title: "Fleet dashboard",
  subtitle: "100 recorded FD001 test engines · every estimate computed in R",
  navHome: "Explorer",
  navDash: "Dashboard",
  navLab: "3D lab",
  loading: "Loading the R exports…",
  models: { age: "Age only", age_sensor_3: "Age + Sensor 3", expanded: "Expanded" } as Record<ModelKey, string>,
  bands: { good: "Healthy", watch: "Watch", plan: "Plan maintenance", ground: "Ground now" } as Record<Band, string>,
  cycles: "cycles",
  cycle: "Cycle",
  kpiEngines: "Test engines",
  kpiEnginesNote: "Run to an unknown point, then stopped",
  kpiBest: "Best model error (MAE)",
  kpiBestNote: (pct: number, base: string) => `${pct}% lower than ${base}`,
  kpiBias: "Average bias",
  kpiBiasNote: "Estimates run late: they overstate life left",
  kpiDue: "Due within 30 cycles",
  kpiDueNote: "Engines whose official RUL is 30 or less",
  replayTitle: "Fleet replay",
  replayLede: "Every engine replayed together, coloured by the chosen model's remaining-life estimate.",
  model: "Model",
  play: "Play",
  pause: "Pause",
  progress: "Replay progress",
  ofLife: "of each recorded life",
  hoverHint: "Hover an engine for details · click to inspect it",
  engine: "Engine",
  official: "Official RUL",
  officialEnd: "official RUL at the last cycle",
  detailTitle: (id: number) => `Engine ${id}`,
  detailLede: "Each model's estimate against the official countdown. The orange line is the replay position.",
  sensors: "Sensors the expanded model uses",
  plannerTitle: "Maintenance simulator",
  plannerLede: "A simple rule at each engine's last recorded cycle: pull it for maintenance when the model's estimate drops to the threshold or below. Which engines does each model catch?",
  threshold: "Pull when estimate ≤",
  due: "An engine is due when official RUL ≤",
  caught: "Caught in time",
  missed: "Missed (flies past due)",
  falseAlarm: "Pulled early",
  clear: "Correctly left flying",
  wasted: "life pulled early",
  findSafe: "Safe threshold",
  safeTitle: "Cost of catching every due engine",
  safeLede: (n: number) => `Threshold each model needs to miss none of the ${n} due engines, and the official life still left in engines it pulls too early.`,
  safeAt: (t: number, fa: number) => `threshold ${t} · ${fa} pulled early`,
  parityTitle: "Estimate vs official RUL",
  parityLede: "At each engine's last cycle. Points above the diagonal overstate the life left, the risky direction.",
  perfect: "Perfect estimate",
  risky: "Overestimate (risky)",
  safeSide: "Underestimate (safe side)",
  actualAxis: "Official RUL (cycles)",
  predAxis: "Estimated RUL (cycles)",
  errorTitle: "Where each model misses",
  errorLede: "Estimate minus official RUL for all 100 engines. The line marks the bias R reports.",
  errorAxis: "Error (cycles) · right of zero = overestimate",
  biasR: (b: string) => `bias ${b} (R)`,
  scoreTitle: "Scorecard",
  scoreLede: "Test-set scores exported from R. The tick shows the same model under 5-fold cross-validation on the training engines.",
  cv: "Cross-validation (training)",
  test: "Test set",
  findingsTitle: "What the numbers say",
  findings: (f: Findings) => [
    `Adding sensors pays off: the expanded model cuts the average error from ${f.maeAge} to ${f.maeExp} cycles.`,
    `All three models lean optimistic (bias about +${f.bias} cycles), so a raw estimate should not be trusted near the end of life.`,
    `With a ${f.t}-cycle rule, age only misses ${f.missAge} of ${f.due} due engines; the expanded model misses ${f.missExp}.`,
    `To miss none, the expanded model pulls ${f.wasteExp} cycles of life early, against ${f.wasteAge} for age only: ${f.saving}% less waste.`,
  ],
  table: "Show as table",
  hideTable: "Hide table",
  source: "Source: explorer_data/*.csv, exported by R",
  liveTitle: (id: number) => `Live flight · engine ${id}`,
  liveLede: "One flight is one cycle. Press play to fly this engine through its whole recorded life and watch its condition change, using the real sensor readings and R's estimate at every flight.",
  playLife: "Fly its life",
  openEngine: "Open the engine",
  openEngineHint: "Click the glowing engine on the aircraft to open it.",
  backToAircraft: "← Back to the aircraft",
  cutaway: "Cutaway",
  exploded: "Exploded",
  engineViewHint: "The HPC (compressor) takes R's health colour; the spool slows as the engine wears. Drag to turn it, hover a part for its name.",
  statusNow: "Condition now",
  officialNow: "Official RUL",
  officialNote: "The official RUL is only known after the fact; the models never see it.",
  simulate: "Simulate this engine",
  viewCharts: "View its charts",
  guideToggle: "How to read this",
  flight: "Flight",
  cautionOff: "No caution",
  cautionPlan: "Caution · plan maintenance",
  cautionGround: "Master caution · ground the engine",
  vsFirst: "Change since its first 10 flights",
  sensorTag: { sensor_3: "T30", sensor_4: "T50", sensor_11: "Ps30" } as Record<"sensor_3" | "sensor_4" | "sensor_11", string>,
  sensorName: { sensor_3: "HPC outlet temp.", sensor_4: "LPT outlet temp.", sensor_11: "HPC outlet pressure" } as Record<"sensor_3" | "sensor_4" | "sensor_11", string>,
  sensorUnit: { sensor_3: "°R", sensor_4: "°R", sensor_11: "psia" } as Record<"sensor_3" | "sensor_4" | "sensor_11", string>,
  narrate: (n: Narration): string => {
    const head = `Flight ${n.flight} of ${n.flights}. `;
    const body = {
      good: `The engine is healthy: ${n.model} estimates ${n.rul} cycles left. As the high-pressure compressor (HPC) wears, watch T30 and T50 creep up and Ps30 drift.`,
      watch: `Wear is showing. T30 is ${n.t30} °R from its first flights and ${n.model} now estimates ${n.rul} cycles left, so the engine goes under watch.`,
      plan: `Only ${n.rul} cycles left by ${n.model}. Time to book the shop visit: the ring turns amber-red and the smoke trail thickens.`,
      ground: `${n.model} estimates ${n.rul} cycles: ground the engine. Flying on risks a compressor failure in service.`,
    }[n.band];
    const end = n.actual === null ? "" : ` The record ends here. The official RUL was ${n.actual} cycles, so the estimate was off by ${n.error}.`;
    return head + body + end;
  },
  guide: [
    ["Ring colour", "around the intake of the right-hand engine shows the chosen model's estimate from R: green healthy, amber watch, red near the end."],
    ["Gauges", "are the real recorded sensor values for this flight from NASA C-MAPSS, with their change since the engine's first 10 flights. Rising temperatures mean the compressor is wearing."],
    ["Smoke trail", "is a visual cue only: it appears once the estimate drops below 75 cycles and thickens as it falls. Real HPC wear does not always produce visible smoke."],
    ["Caution light", "turns on when the estimate falls below 30 cycles (plan) and becomes a master caution below 15 (ground)."],
    ["Bottom bar", "shows how far through its recorded life the engine is. Click the engine in 3D to open it and watch it spin."],
  ] as [string, string][],
};

export interface Findings {
  maeAge: string;
  maeExp: string;
  bias: string;
  t: number;
  due: number;
  missAge: number;
  missExp: number;
  wasteAge: number;
  wasteExp: number;
  saving: number;
}

type Strings = typeof en;

const ar: Strings = {
  ...en,
  dir: "rtl" as unknown as "ltr",
  title: "داشبورد الأسطول",
  subtitle: "100 محرك اختبار مسجّل من FD001 · كل التقديرات محسوبة في R",
  navHome: "المستكشف",
  navDash: "الداشبورد",
  navLab: "معمل 3D",
  loading: "بنحمّل ملفات R…",
  models: { age: "العمر فقط", age_sensor_3: "العمر + حساس 3", expanded: "الموسّع" },
  bands: { good: "سليم", watch: "تحت المراقبة", plan: "خطّط للصيانة", ground: "وقّفه دلوقتي" },
  cycles: "دورة",
  cycle: "الدورة",
  kpiEngines: "محركات الاختبار",
  kpiEnginesNote: "اشتغلت لنقطة مجهولة ووقفت",
  kpiBest: "خطأ أحسن موديل (MAE)",
  kpiBestNote: (pct, base) => `أقل بـ ${pct}% من ${base}`,
  kpiBias: "متوسط الانحياز",
  kpiBiasNote: "التقديرات متأخرة: بتبالغ في العمر المتبقي",
  kpiDue: "مستحقة خلال 30 دورة",
  kpiDueNote: "محركات عمرها الرسمي المتبقي 30 أو أقل",
  replayTitle: "إعادة تشغيل الأسطول",
  replayLede: "كل المحركات بتتعاد مع بعض، ولونها حسب تقدير الموديل المختار للعمر المتبقي.",
  model: "الموديل",
  play: "تشغيل",
  pause: "إيقاف",
  progress: "تقدّم الإعادة",
  ofLife: "من عمر كل محرك المسجّل",
  hoverHint: "قف على أي محرك للتفاصيل · اضغط عشان تفحصه",
  engine: "محرك",
  official: "العمر الرسمي المتبقي",
  officialEnd: "العمر الرسمي عند آخر دورة",
  detailTitle: (id) => `محرك ${id}`,
  detailLede: "تقدير كل موديل قدام العد التنازلي الرسمي. الخط البرتقالي هو مكان الإعادة.",
  sensors: "الحساسات اللي الموديل الموسّع بيستخدمها",
  plannerTitle: "محاكي الصيانة",
  plannerLede: "قاعدة بسيطة عند آخر دورة مسجّلة لكل محرك: ندخّله الصيانة لما تقدير الموديل ينزل للحد ده أو أقل. مين فيهم بيلحق المحركات؟",
  threshold: "دخّله الصيانة لما التقدير ≤",
  due: "المحرك مستحق لما العمر الرسمي ≤",
  caught: "اتلحق في وقته",
  missed: "فاته (طار بعد ميعاده)",
  falseAlarm: "اتسحب بدري",
  clear: "اتساب يطير صح",
  wasted: "عمر اتسحب بدري",
  findSafe: "الحد الآمن",
  safeTitle: "تمن إننا نلحق كل المحركات المستحقة",
  safeLede: (n) => `الحد اللي كل موديل محتاجه عشان مايفوتوش ولا محرك من الـ ${n} المستحقين، والعمر الرسمي اللي لسه فاضل في المحركات اللي بيسحبها بدري.`,
  safeAt: (t, fa) => `الحد ${t} · ${fa} اتسحبوا بدري`,
  parityTitle: "التقدير قدام العمر الرسمي",
  parityLede: "عند آخر دورة لكل محرك. النقط فوق القطر بتبالغ في العمر المتبقي، وده الاتجاه الخطر.",
  perfect: "تقدير مظبوط",
  risky: "مبالغة (خطر)",
  safeSide: "تقليل (الجانب الآمن)",
  actualAxis: "العمر الرسمي (دورات)",
  predAxis: "العمر المقدّر (دورات)",
  errorTitle: "كل موديل بيغلط فين",
  errorLede: "التقدير ناقص العمر الرسمي للـ 100 محرك. الخط بيعلّم الانحياز اللي R بيطلّعه.",
  errorAxis: "الخطأ (دورات) · يمين الصفر = مبالغة",
  biasR: (b) => `انحياز ${b} (R)`,
  scoreTitle: "لوحة النتائج",
  scoreLede: "نتائج بيانات الاختبار من R. العلامة بتوضح نفس الموديل في cross-validation بـ 5 أجزاء على محركات التدريب.",
  cv: "Cross-validation (تدريب)",
  test: "بيانات الاختبار",
  findingsTitle: "الأرقام بتقول إيه",
  findings: (f) => [
    `إضافة الحساسات فرقت: الموديل الموسّع نزّل متوسط الخطأ من ${f.maeAge} لـ ${f.maeExp} دورة.`,
    `التلات موديلات متفائلين (انحياز حوالي +${f.bias} دورة)، فمينفعش نثق في التقدير الخام قرب آخر العمر.`,
    `بقاعدة ${f.t} دورة، موديل العمر فقط بيفوّت ${f.missAge} من ${f.due} محرك مستحق؛ والموسّع بيفوّت ${f.missExp}.`,
    `عشان مايفوتش ولا واحد، الموسّع بيسحب ${f.wasteExp} دورة عمر بدري، قصاد ${f.wasteAge} لموديل العمر فقط: هدر أقل بـ ${f.saving}%.`,
  ],
  table: "اعرضها جدول",
  hideTable: "اخفي الجدول",
  source: "المصدر: explorer_data/*.csv، متصدّرة من R",
  liveTitle: (id) => `رحلة حية · محرك ${id}`,
  liveLede: "كل رحلة = دورة واحدة. دوس تشغيل وطيّر المحرك ده في عمره المسجّل كله، وشوف حالته بتتغير بقراءات الحساسات الحقيقية وتقدير R في كل رحلة.",
  playLife: "طيّر عمره",
  openEngine: "افتح المحرك",
  openEngineHint: "اضغط على المحرك المضيء في الطيارة عشان تفتحه.",
  backToAircraft: "→ ارجع للطيارة",
  cutaway: "مقطع",
  exploded: "مفكك",
  engineViewHint: "الـ HPC (الضاغط) بياخد لون الحالة من R، وسرعة الدوران بتقل مع التآكل. اسحب عشان تلفّه، وقف على أي جزء تعرف اسمه.",
  statusNow: "حالته دلوقتي",
  officialNow: "العمر الرسمي",
  officialNote: "العمر الرسمي بيتعرف بعد ما الحدث يخلص بس؛ الموديلات عمرها ما بتشوفه.",
  simulate: "شغّل المحاكاة على المحرك ده",
  viewCharts: "شوف رسوماته",
  guideToggle: "إزاي تقرا الشاشة",
  flight: "رحلة",
  cautionOff: "مافيش تحذير",
  cautionPlan: "تحذير · خطّط للصيانة",
  cautionGround: "تحذير رئيسي · وقّف المحرك",
  vsFirst: "التغيير من أول 10 رحلات",
  sensorTag: { sensor_3: "T30", sensor_4: "T50", sensor_11: "Ps30" },
  sensorName: { sensor_3: "حرارة خروج الـ HPC", sensor_4: "حرارة خروج الـ LPT", sensor_11: "ضغط خروج الـ HPC" },
  sensorUnit: { sensor_3: "°R", sensor_4: "°R", sensor_11: "psia" },
  narrate: (n) => {
    const head = `رحلة ${n.flight} من ${n.flights}. `;
    const body = {
      good: `المحرك سليم: ${n.model} مقدّر إن فاضل ${n.rul} دورة. ومع تآكل الضاغط عالي الضغط (HPC) هتلاحظ T30 وT50 بيزيدوا وPs30 بيتحرك.`,
      watch: `التآكل بدأ يبان. T30 اتغيرت ${n.t30} °R عن أول رحلاته، و${n.model} بقى مقدّر ${n.rul} دورة، فالمحرك دخل تحت المراقبة.`,
      plan: `فاضل ${n.rul} دورة بس حسب ${n.model}. وقت حجز الصيانة: الحلقة بقت برتقالي-أحمر والدخان بيتقل.`,
      ground: `${n.model} مقدّر ${n.rul} دورة: وقّف المحرك. لو كمّل طيران ممكن الضاغط يفشل وهو شغال.`,
    }[n.band];
    const end = n.actual === null ? "" : ` التسجيل خلص هنا. العمر الرسمي كان ${n.actual} دورة، يعني التقدير غلط بـ ${n.error}.`;
    return head + body + end;
  },
  guide: [
    ["لون الحلقة", "حوالين مدخل المحرك اليمين بيوضح تقدير الموديل المختار من R: أخضر سليم، أصفر مراقبة، أحمر قرب النهاية."],
    ["العدادات", "دي قراءات الحساسات الحقيقية المسجّلة للرحلة دي من NASA C-MAPSS، ومعاها التغيير من أول 10 رحلات. ارتفاع الحرارة معناه إن الضاغط بيتآكل."],
    ["الدخان", "علامة بصرية بس: بيظهر لما التقدير ينزل تحت 75 دورة وبيتقل كل ما ينزل. تآكل الـ HPC الحقيقي مش دايماً بيطلّع دخان باين."],
    ["لمبة التحذير", "بتنوّر لما التقدير ينزل تحت 30 دورة (خطّط)، وبتبقى تحذير رئيسي تحت 15 (وقّف)."],
    ["الشريط اللي تحت", "بيوضح المحرك وصل فين في عمره المسجّل. اضغط على المحرك في الـ 3D عشان تفتحه وتشوفه بيلف."],
  ],
};

export const STRINGS: Record<Lang, Strings> = { en, ar };
export type { Strings };
