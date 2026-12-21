import { describe, expect, it } from "vitest";
import { formatMoney, formatPercent, normalizeWebsite } from "./format";

describe("display formatting", () => {
  it("formats whole US dollars", () => {
    expect(formatMoney(125000)).toBe("$125,000");
  });
  it("formats probability", () => {
    expect(formatPercent(75)).toBe("75%");
  });
  it("normalizes domains to URLs", () => {
    expect(normalizeWebsite("example.com")).toBe("https://example.com");
    expect(normalizeWebsite("https://example.com")).toBe("https://example.com");
  });
});
