// Dashboard views over the R exports. Every RUL estimate comes from R; this module
// only picks, counts and compares them (no model is fitted or re-scored here).
import { MODELS, type CycleRecord, type Engine, type ModelKey } from "./fleet.ts";

/** Display bands for a predicted RUL, in cycles. Thresholds are presentation choices. */
export const BANDS = [
  { key: "ground", min: 0 },
  { key: "plan", min: 15 },
  { key: "watch", min: 30 },
  { key: "good", min: 75 },
] as const;
export type Band = (typeof BANDS)[number]["key"];

export function bandOf(rul: number): Band {
  let band: Band = "ground";
  for (const b of BANDS) if (rul >= b.min) band = b.key;
  return band;
}

/** The record an engine is at when `progress` (0–1) of its recorded life has been replayed. */
export function recordAt(engine: Engine, progress: number): CycleRecord {
  const n = engine.cycles.length;
  const index = Math.min(n - 1, Math.max(0, Math.round(progress * n) - 1));
  return engine.cycles[index]!;
}

/**
 * Official RUL at any recorded cycle. FD001 gives the RUL at the last recorded cycle,
 * and each earlier cycle had exactly that much more life left.
 */
export function trueRulAt(engine: Engine, cycle: number): number {
  return engine.actualRul + (engine.cycles.length - cycle);
}

export function endpoint(engine: Engine): CycleRecord {
  return engine.cycles[engine.cycles.length - 1]!;
}

export type Decision = "caught" | "missed" | "false_alarm" | "clear";

export interface PlannerResult {
  decisions: Decision[];
  caught: number;
  missed: number;
  falseAlarm: number;
  clear: number;
  /** Official cycles of life still left in engines pulled although they were not yet due. */
  wastedLife: number;
}

/**
 * Maintenance rule at the last recorded cycle: pull an engine when the model's RUL is at
 * most `threshold`. An engine is truly due when its official RUL is at most `due`.
 */
export function planner(engines: Engine[], model: ModelKey, threshold: number, due: number): PlannerResult {
  const result: PlannerResult = { decisions: [], caught: 0, missed: 0, falseAlarm: 0, clear: 0, wastedLife: 0 };
  for (const engine of engines) {
    const pulled = endpoint(engine).predictions[model] <= threshold;
    const isDue = engine.actualRul <= due;
    const decision: Decision = pulled ? (isDue ? "caught" : "false_alarm") : isDue ? "missed" : "clear";
    result.decisions.push(decision);
    if (decision === "caught") result.caught += 1;
    else if (decision === "missed") result.missed += 1;
    else if (decision === "false_alarm") {
      result.falseAlarm += 1;
      result.wastedLife += engine.actualRul;
    } else result.clear += 1;
  }
  return result;
}

/** Smallest whole-cycle threshold at which the rule misses no due engine (0 if none are due). */
export function safeThreshold(engines: Engine[], model: ModelKey, due: number): number {
  const dueEngines = engines.filter((e) => e.actualRul <= due);
  if (!dueEngines.length) return 0;
  return Math.ceil(Math.max(...dueEngines.map((e) => endpoint(e).predictions[model])));
}

/** Prediction minus official RUL at each engine's last cycle. */
export function endpointErrors(engines: Engine[], model: ModelKey): number[] {
  return engines.map((e) => endpoint(e).predictions[model] - e.actualRul);
}

export function countBands(engines: Engine[], model: ModelKey, progress: number): Record<Band, number> {
  const counts: Record<Band, number> = { ground: 0, plan: 0, watch: 0, good: 0 };
  for (const engine of engines) counts[bandOf(recordAt(engine, progress).predictions[model])] += 1;
  return counts;
}

export const modelKeys = MODELS.map((m) => m.key);
