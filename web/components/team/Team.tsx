"use client";

import { useSiteLanguage } from "@/lib/lang";
import { SiteHeader } from "../SiteHeader";
import { PixelAvatar, type Look } from "./PixelAvatar";

interface Person {
  en: string;
  ar: string;
  role: "doctor" | "ta" | "member";
  look: Look;
}

const STAFF: Person[] = [
  {
    en: "Dr. Maha Hamed",
    ar: "د. مها حامد",
    role: "doctor",
    look: { kind: "hijab", skin: "#e9b98f", main: "#6d4c7d", clothes: "#f1efe9", glasses: true, badge: "stethoscope" },
  },
  {
    en: "Eng. Ahmed Nazih",
    ar: "م. أحمد نزيه",
    role: "ta",
    look: { kind: "short", skin: "#d9a273", main: "#2b211c", clothes: "#3c6e9f", glasses: true, beard: true, badge: "pen" },
  },
];

const TEAM: Person[] = [
  { en: "Nourhan Khaled", ar: "نورهان خالد", role: "member", look: { kind: "hijab", skin: "#f0c39b", main: "#c96f7a", clothes: "#2f3b4c" } },
  { en: "Safa Nasr El-Din", ar: "صفا نصر الدين", role: "member", look: { kind: "hijab", skin: "#e2ad82", main: "#3f7f6e", clothes: "#e8dccb" } },
  { en: "Baraa Allam", ar: "براء علام", role: "member", look: { kind: "short", skin: "#e0aa7c", main: "#3a2a1f", clothes: "#4a3d5c", beard: true } },
  { en: "Alaa Ahmed", ar: "آلاء أحمد", role: "member", look: { kind: "hijab", skin: "#d8a072", main: "#3e5f9a", clothes: "#c9cfd6", glasses: true } },
  { en: "Eslam Wael", ar: "إسلام وائل", role: "member", look: { kind: "short", skin: "#dba878", main: "#1f1915", clothes: "#e76624" } },
];

const T = {
  en: {
    eyebrow: "AEROGUARD · Modern Regression",
    title: "The team",
    lede: "The people behind the engine-life study: our course staff and the five of us who built it.",
    staff: "Course staff",
    team: "Project team",
    roles: { doctor: "Course instructor", ta: "Teaching assistant", member: "Team member" },
    note: "Portraits are hand-made pixel art, not photos.",
  },
  ar: {
    eyebrow: "AEROGUARD · الانحدار الحديث",
    title: "الفريق",
    lede: "الناس اللي ورا دراسة عمر المحركات: دكتورة ومعيد المادة، واحنا الخمسة اللي عملناه.",
    staff: "فريق التدريس",
    team: "فريق المشروع",
    roles: { doctor: "دكتورة المادة", ta: "معيد المادة", member: "عضو الفريق" },
    note: "الصور رسومات بيكسل آرت متعملة باليد، مش صور حقيقية.",
  },
};

export function Team() {
  const [lang, setLang] = useSiteLanguage();
  const t = T[lang];

  const card = (p: Person, i: number) => (
    <li key={p.en} className={`team-card role-${p.role}`}>
      <div className="team-frame">
        <PixelAvatar look={p.look} label={lang === "ar" ? p.ar : p.en} delay={i * 0.37} />
      </div>
      <h3>{lang === "ar" ? p.ar : p.en}</h3>
      <p className="team-name-alt" lang={lang === "ar" ? "en" : "ar"} dir={lang === "ar" ? "ltr" : "rtl"}>
        {lang === "ar" ? p.en : p.ar}
      </p>
      <span className="team-role">{t.roles[p.role]}</span>
    </li>
  );

  return (
    <>
      <SiteHeader page="team" lang={lang} setLang={setLang} />
      <main className="team" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
        <header className="team-head">
          <p className="eyebrow">{t.eyebrow}</p>
          <h1>{t.title}</h1>
          <p className="lede">{t.lede}</p>
        </header>

        <section aria-labelledby="staff-h">
          <h2 id="staff-h" className="team-section">{t.staff}</h2>
          <ul className="team-grid team-grid-staff">{STAFF.map(card)}</ul>
        </section>

        <section aria-labelledby="team-h">
          <h2 id="team-h" className="team-section">{t.team}</h2>
          <ul className="team-grid">{TEAM.map((p, i) => card(p, i + STAFF.length))}</ul>
        </section>

        <p className="team-note">{t.note}</p>
      </main>
    </>
  );
}
