import i18n from "../i18n/i18n";

export function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function formatDate(value?: string | null): string {
  if (!value) return i18n.t("format.notSet");
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString(
    i18n.resolvedLanguage || "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    },
  );
}

export function formatMonth(value: string): string {
  return new Date(`${value.slice(0, 7)}-01T12:00:00`).toLocaleDateString(
    i18n.resolvedLanguage || "en-US",
    { month: "short" },
  );
}
