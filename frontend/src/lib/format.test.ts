import { describe, expect, it } from "vitest";
import {
  formatMoney,
  formatNumber,
  formatPercent,
  normalizeWebsite,
} from "./format";
import i18n from "../i18n/i18n";

describe("display formatting", () => {
  it("formats whole US dollars", () => {
    expect(formatMoney(125000)).toBe("$125,000");
  });
  it("formats probability", () => {
    expect(formatPercent(75)).toContain("75");
  });
  it("formats numbers using the active locale", async () => {
    await i18n.changeLanguage("es-ES");
    expect(formatNumber(125000)).toBe("125.000");
    await i18n.changeLanguage("en-US");
  });
  it("normalizes domains to URLs", () => {
    expect(normalizeWebsite("example.com")).toBe("https://example.com");
    expect(normalizeWebsite("https://example.com")).toBe("https://example.com");
  });
  it("formats locale-aware currency and percentages", async () => {
    await i18n.changeLanguage("es-ES");
    expect(formatMoney(125000)).toContain("125.000");
    expect(formatPercent(75)).toContain("75");
    await i18n.changeLanguage("ja-JP");
    expect(formatMoney(125000)).toContain("125,000");
  });
});
