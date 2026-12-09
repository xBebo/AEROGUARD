"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadFleetData as loadData, type FleetData } from "@/lib/load";
import { Explorer } from "./Explorer";
import { MethodDialog } from "./MethodDialog";

type Data = FleetData;
type Status = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; data: Data };

export function Aeroguard() {
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    loadData().then(
      (data) => live && setStatus({ kind: "ready", data }),
      (error: unknown) => live && setStatus({ kind: "error", message: error instanceof Error ? error.message : String(error) }),
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  return (
    <>
      <header className="masthead">
        <a className="wordmark" href="#main">
          <span className="wordmark-name">AEROGUARD</span>
          <span className="wordmark-sub">Remaining useful life · FD001</span>
        </a>
        <nav aria-label="Sections">
          <a href="#main">Explorer</a>
          <a href="#fleet">Fleet results</a>
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/lab">3D lab</Link>
          <MethodDialog cvTerms={status.kind === "ready" ? (status.data.cv[0]?.expandedTerms ?? null) : null} />
        </nav>
      </header>
      <main id="main">
        {status.kind === "ready" && <Explorer {...status.data} />}
        {status.kind === "loading" && (
          <p className="status" role="status">Loading 100 recorded test engines…</p>
        )}
        {status.kind === "error" && (
          <div className="status status-error" role="alert">
            <h1>The engine records could not be loaded</h1>
            <p>{status.message}</p>
            <p>
              Run <code>npm run data:sync</code> in the <code>web</code> folder to copy the R exports from <code>explorer_data/</code>, then
              retry. If the exports themselves are missing, run <code>export_explorer_data.R</code> and <code>export_cv_scores.R</code> from the
              project root first.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setStatus({ kind: "loading" });
                setAttempt((n) => n + 1);
              }}
            >
              Retry
            </button>
          </div>
        )}
      </main>
      <footer className="colophon">
        <p>
          AEROGUARD · Modern Regression project. Data: NASA C-MAPSS FD001 recorded simulations. All model estimates come from R; this page only
          displays them. Engine drawing illustrative.
        </p>
      </footer>
    </>
  );
}
