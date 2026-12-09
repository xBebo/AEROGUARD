"use client";

// Site language, remembered in localStorage and shared by every page (and tab).
// The server always renders English; the saved choice applies right after hydration.
import { useSyncExternalStore } from "react";

export type SiteLanguage = "en" | "ar";
const KEY = "aeroguard-lang";
const listeners = new Set<() => void>();

function read(): SiteLanguage {
  try {
    return localStorage.getItem(KEY) === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => e.key === KEY && onChange();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function setSiteLanguage(lang: SiteLanguage) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // Storage blocked (private mode): the choice still applies until reload.
  }
  listeners.forEach((l) => l());
}

export function useSiteLanguage(): [SiteLanguage, (lang: SiteLanguage) => void] {
  const lang = useSyncExternalStore(subscribe, read, () => "en" as const);
  return [lang, setSiteLanguage];
}
