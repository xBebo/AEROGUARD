// Run with `npm test`. Checks the dashboard views against the real R exports.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { bandOf, countBands, endpoint, endpointErrors, planner, recordAt, safeThreshold, trueRulAt } from "./dashboard.ts";
import { parseCycles } from "./fleet.ts";

const engines = parseCycles(readFileSync(new URL("../../explorer_data/fd001_test_cycles.csv", import.meta.url), "utf8"));
const engine = (id: number) => engines.find((e) => e.id === id)!;

test("bands cover every RUL with the documented edges", () => {
  assert.equal(bandOf(0), "ground");
  assert.equal(bandOf(14.99), "ground");
  assert.equal(bandOf(15), "plan");
  assert.equal(bandOf(30), "watch");
  assert.equal(bandOf(75), "good");
  assert.equal(bandOf(400), "good");
});

test("replay progress maps to the first and last records", () => {
  const e = engine(1);
  assert.equal(recordAt(e, 0).cycle, 1);
  assert.equal(recordAt(e, 1).cycle, e.cycles.length);
  assert.equal(recordAt(e, 0.5).cycle, Math.round(0.5 * e.cycles.length));
});

test("official RUL counts down to the endpoint value", () => {
  const e = engine(81);
  assert.equal(trueRulAt(e, e.cycles.length), e.actualRul);
  assert.equal(trueRulAt(e, 1), e.actualRul + e.cycles.length - 1);
});

test("planner decisions partition the fleet and match a hand count", () => {
  const r = planner(engines, "expanded", 30, 30);
  assert.equal(r.caught + r.missed + r.falseAlarm + r.clear, engines.length);
  const pulled = engines.filter((e) => endpoint(e).predictions.expanded <= 30);
  const due = engines.filter((e) => e.actualRul <= 30);
  assert.equal(r.caught + r.falseAlarm, pulled.length);
  assert.equal(r.caught + r.missed, due.length);
});

test("safe threshold misses nothing, one cycle lower misses something", () => {
  for (const model of ["age", "age_sensor_3", "expanded"] as const) {
    const t = safeThreshold(engines, model, 30);
    assert.equal(planner(engines, model, t, 30).missed, 0);
    assert.ok(planner(engines, model, t - 1, 30).missed > 0, model);
  }
});

test("endpoint errors agree with the positive bias R reports", () => {
  const errors = endpointErrors(engines, "age");
  const bias = errors.reduce((a, b) => a + b, 0) / errors.length;
  assert.ok(Math.abs(bias - 16.33) < 0.01, `bias ${bias}`);
});

test("band counts add up to the fleet", () => {
  const c = countBands(engines, "expanded", 1);
  assert.equal(c.ground + c.plan + c.watch + c.good, engines.length);
});
