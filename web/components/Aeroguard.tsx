"use client";

import { useEffect, useState } from "react";
import { loadFleetData as loadData, type FleetData } from "@/lib/load";
import { Explorer } from "./Explorer";
import { MethodDialog } from "./MethodDialog";
import { SiteHeader } from "./SiteHeader";
import { HOME_STRINGS } from "./homeStrings";
import { useSiteLanguage } from "@/lib/lang";

type Data = FleetData;
type Status = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; data: Data };

export function Aeroguard() {
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [lang, setLang] = useSiteLanguage();
  const t = HOME_STRINGS[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";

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
      <SiteHeader
        page="home"
        lang={lang}
        setLang={setLang}
        extra={
          <>
            <a href="#fleet">{t.fleetLink}</a>
            <MethodDialog cvTerms={status.kind === "ready" ? (status.data.cv[0]?.expandedTerms ?? null) : null} t={t} />
          </>
        }
      />
      <main id="main" dir={dir} lang={lang}>
        {status.kind === "ready" && <Explorer {...status.data} t={t} />}
        {status.kind === "loading" && (
          <p className="status" role="status">{t.loading}</p>
        )}
        {status.kind === "error" && (
          <div className="status status-error" role="alert">
            <h1>{t.loadErrorTitle}</h1>
            <p>{status.message}</p>
            <p>{t.loadErrorHelp((s) => <code dir="ltr">{s}</code>)}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setStatus({ kind: "loading" });
                setAttempt((n) => n + 1);
              }}
            >
              {t.retry}
            </button>
          </div>
        )}
      </main>
      <footer className="colophon" dir={dir} lang={lang}>
        <p>{t.footer}</p>
      </footer>
    </>
  );
}
