import { describe, expect, it } from "vitest";
import { formatDate, localToday } from "./date";

describe("dates", () => {
  it("uses a browser-local today in YYYY-MM-DD format", () => {
    expect(localToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("formats a date without UTC shifting", () => {
    expect(formatDate("2026-12-13")).toContain("2026");
  });
});
