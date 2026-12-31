import { describe, expect, it } from "vitest";
import { formatDate, formatMonth, localToday } from "./date";
import i18n from "../i18n/i18n";

describe("dates", () => {
  it("uses a browser-local today in YYYY-MM-DD format", () => {
    expect(localToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("formats a date without UTC shifting", () => {
    expect(formatDate("2026-12-13")).toContain("2026");
  });
  it("formats dates and month labels with the active locale", async () => {
    await i18n.changeLanguage("es-ES");
    expect(formatDate("2026-12-13")).toContain("dic");
    expect(formatMonth("2026-12-01")).toBe("dic");
    await i18n.changeLanguage("ja-JP");
    expect(formatMonth("2026-12-01")).toContain("12");
    await i18n.changeLanguage("en-US");
  });
});
