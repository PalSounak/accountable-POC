import i18n from "../i18n/i18n";

export const formatMoney = (value: number) =>
  new Intl.NumberFormat(i18n.resolvedLanguage || "en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

export const formatPercent = (value: number) =>
  new Intl.NumberFormat(i18n.resolvedLanguage || "en-US", {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(value / 100);

export const formatNumber = (value: number) =>
  new Intl.NumberFormat(i18n.resolvedLanguage || "en-US").format(value);

export function normalizeWebsite(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}
