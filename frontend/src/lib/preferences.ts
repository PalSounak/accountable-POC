import { api } from "./api";
import { changeLocale, isSupportedLocale, type Locale } from "../i18n/i18n";

export async function loadProfileLocale(): Promise<void> {
  try {
    const preference = await api<{ locale: string | null }>("/preferences");
    if (isSupportedLocale(preference.locale)) changeLocale(preference.locale);
  } catch {
    // The browser preference remains the fallback when the API is unavailable.
  }
}

export async function saveProfileLocale(locale: Locale): Promise<void> {
  changeLocale(locale);
  await api("/preferences", {
    method: "PUT",
    body: JSON.stringify({ locale }),
  });
}
