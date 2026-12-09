// Fetches and validates the R exports copied into public/data by `npm run data:sync`.
import { DataError, parseCycles, parseScores, type Engine, type ScoreRow } from "./fleet.ts";

export interface FleetData {
  engines: Engine[];
  test: ScoreRow[];
  cv: ScoreRow[];
}

async function fetchText(file: string) {
  const response = await fetch(`/data/${file}`);
  if (!response.ok) throw new DataError(`Could not load /data/${file} (HTTP ${response.status}).`);
  return response.text();
}

export async function loadFleetData(): Promise<FleetData> {
  const [cycles, test, cv] = await Promise.all(
    ["fd001_test_cycles.csv", "fd001_test_scores.csv", "fd001_cv_scores.csv"].map(fetchText),
  );
  return {
    engines: parseCycles(cycles!),
    test: parseScores(test!, "fd001_test_scores.csv", ["all_test_endpoints", "actual_rul_50_or_less"]),
    cv: parseScores(cv!, "fd001_cv_scores.csv", ["training_cv_pooled"]),
  };
}
