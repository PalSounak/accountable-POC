import { describe, expect, it, vi } from "vitest";
import en from "./locales/en-US.json";
import es from "./locales/es-ES.json";
import ja from "./locales/ja-JP.json";
import i18n, {
  changeLocale,
  getInitialLocale,
  LOCALE_STORAGE_KEY,
} from "./i18n";

function flatten(value: unknown, prefix = ""): string[] {
  if (!value || typeof value !== "object") return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    flatten(child, prefix ? `${prefix}.${key}` : key),
  );
}

function flattenStrings(value: unknown, prefix = ""): Record<string, string> {
  if (!value || typeof value !== "object") return { [prefix]: String(value) };
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, child]) =>
      Object.entries(flattenStrings(child, prefix ? `${prefix}.${key}` : key)),
    ),
  );
}

describe("localization resources", () => {
  it("has matching locale keys", () => {
    const english = flattenStrings(en);
    const englishKeys = Object.keys(english).sort();
    expect(flatten(es).sort()).toEqual(englishKeys);
    expect(flatten(ja).sort()).toEqual(englishKeys);
    for (const locale of [es, ja]) {
      const translations = flattenStrings(locale);
      for (const key of englishKeys) {
        const placeholders = (text: string) =>
          [...text.matchAll(/\{\{([^}]+)\}\}/g)]
            .map((match) => match[1])
            .sort();
        expect(placeholders(translations[key]), key).toEqual(
          placeholders(english[key]),
        );
      }
    }
  });

  it("falls back to English for missing keys", () => {
    i18n.addResource(
      "en-US",
      "translation",
      "unit.fallback",
      "English fallback",
    );
    expect(i18n.t("unit.fallback", { lng: "ja-JP" })).toBe("English fallback");
  });

  it("persists and immediately updates the locale", async () => {
    localStorage.clear();
    changeLocale("es-ES");
    await i18n.changeLanguage("es-ES");
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("es-ES");
    expect(document.documentElement.lang).toBe("es-ES");
    expect(i18n.resolvedLanguage).toBe("es-ES");
  });

  it("defaults to English without browser auto-detection", () => {
    localStorage.clear();
    expect(getInitialLocale()).toBe("en-US");
  });

  it("logs missing translation keys", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    i18n.t("missing.test.key", { lng: "es-ES" });
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
