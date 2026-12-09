"use client";

// One masthead for every page, built on the home page's original design: wordmark,
// the three page links (current one marked), page-specific extras and, on pages that
// are translated, the EN/AR switch.
import Link from "next/link";
import type { ReactNode } from "react";

export type Page = "home" | "dashboard" | "lab" | "team";
export type SiteLang = "en" | "ar";

const LABELS: Record<SiteLang, { sub: string; pages: Record<Page, string>; nav: string }> = {
  en: { sub: "Remaining useful life · FD001", pages: { home: "Explorer", dashboard: "Dashboard", lab: "3D lab", team: "Team" }, nav: "Pages" },
  ar: { sub: "العمر المتبقي · FD001", pages: { home: "المستكشف", dashboard: "الداشبورد", lab: "معمل 3D", team: "الفريق" }, nav: "الصفحات" },
};
const HREF: Record<Page, string> = { home: "/", dashboard: "/dashboard", lab: "/lab", team: "/team" };

export function SiteHeader({ page, lang = "en", setLang, extra }: { page: Page; lang?: SiteLang; setLang?: (l: SiteLang) => void; extra?: ReactNode }) {
  const l = LABELS[lang];
  return (
    <header className="masthead" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
      <Link className="wordmark" href="/">
        <span className="wordmark-name">AEROGUARD</span>
        <span className="wordmark-sub">{l.sub}</span>
      </Link>
      <div className="masthead-end">
        <nav aria-label={l.nav}>
          {(Object.keys(HREF) as Page[]).map((p) => (
            <Link key={p} href={HREF[p]} aria-current={p === page ? "page" : undefined}>
              {l.pages[p]}
            </Link>
          ))}
        </nav>
        {extra && <div className="masthead-extra">{extra}</div>}
        {setLang && (
          <div className="lang-switch" role="group" aria-label="Language">
            <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
              EN
            </button>
            <button type="button" aria-pressed={lang === "ar"} onClick={() => setLang("ar")}>
              ع
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
