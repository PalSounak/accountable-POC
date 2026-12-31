import { useTranslation } from "react-i18next";
import { changeLocale, SUPPORTED_LOCALES, type Locale } from "../i18n/i18n";
import { saveProfileLocale } from "../lib/preferences";

export default function LocaleSelector({
  signedIn = false,
}: {
  signedIn?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const choose = (locale: Locale) => {
    if (signedIn) {
      void saveProfileLocale(locale).catch(() => undefined);
    } else {
      changeLocale(locale);
    }
  };
  return (
    <label className="locale-selector">
      <span>{t("app.language")}</span>
      <select
        aria-label={t("app.language")}
        value={i18n.resolvedLanguage}
        onChange={(event) => choose(event.target.value as Locale)}
      >
        {SUPPORTED_LOCALES.map((locale) => (
          <option key={locale} value={locale}>
            {t(`locale.${locale}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
