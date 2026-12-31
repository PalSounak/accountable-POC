import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en-US.json";
import es from "./locales/es-ES.json";
import ja from "./locales/ja-JP.json";

export const SUPPORTED_LOCALES = ["en-US", "es-ES", "ja-JP"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const LOCALE_STORAGE_KEY = "accountable-locale";

export function isSupportedLocale(value: unknown): value is Locale {
  return (
    typeof value === "string" && SUPPORTED_LOCALES.includes(value as Locale)
  );
}

export function getInitialLocale(): Locale {
  const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
  return isSupportedLocale(stored) ? stored : "en-US";
}

export function setDocumentLocale(locale: Locale): void {
  document.documentElement.lang = locale;
  document.documentElement.dir = "ltr";
}

void i18n.use(initReactI18next).init({
  resources: {
    "en-US": { translation: en },
    "es-ES": { translation: es },
    "ja-JP": { translation: ja },
  },
  lng: getInitialLocale(),
  fallbackLng: "en-US",
  supportedLngs: [...SUPPORTED_LOCALES],
  load: "currentOnly",
  interpolation: { escapeValue: true },
  returnNull: false,
  saveMissing: true,
  missingKeyHandler: (lngs, ns, key) => {
    console.warn("Missing translation key", { lngs, ns, key });
  },
});

setDocumentLocale(i18n.resolvedLanguage as Locale);
i18n.on("languageChanged", (locale) => {
  if (isSupportedLocale(locale)) setDocumentLocale(locale);
});

export function changeLocale(locale: Locale): void {
  if (!isSupportedLocale(locale)) return;
  localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  void i18n.changeLanguage(locale);
}

export default i18n;
