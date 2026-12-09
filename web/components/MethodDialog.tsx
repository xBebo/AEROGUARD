import { useRef } from "react";
import type { HomeStrings } from "./homeStrings";

export function MethodDialog({ cvTerms, t }: { cvTerms: string | null; t: HomeStrings }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sameSet = cvTerms && !cvTerms.includes("|") ? cvTerms.replace(/sensor_/g, t.sensorWord) : null;

  return (
    <>
      <button type="button" className="btn btn-quiet" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">
        {t.method}
      </button>
      <dialog
        ref={dialog}
        className="method"
        aria-labelledby="method-title"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <div className="method-body">
          <header className="method-head">
            <p className="eyebrow">{t.methodEyebrow}</p>
            <h2 id="method-title">{t.methodTitle}</h2>
            <form method="dialog">
              <button className="btn btn-quiet" aria-label={t.closeLabel}>
                {t.close}
              </button>
            </form>
          </header>

          {t.methodSections(sameSet).map(([title, body]) => (
            <section key={title}>
              <h3>{title}</h3>
              {body}
            </section>
          ))}
        </div>
      </dialog>
    </>
  );
}
