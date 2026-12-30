import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyTheme,
  getStoredTheme,
  getThemeChartColors,
  persistTheme,
  THEME_STORAGE_KEY,
  THEME_CHOICE_STORAGE_KEY,
} from "./theme";

describe("theme utility", () => {
  beforeEach(() => {
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("style");
  });

  it("uses light mode when storage is missing", () => {
    expect(getStoredTheme({ getItem: () => null })).toBe("light");
  });

  it("restores valid stored choices", () => {
    expect(
      getStoredTheme({
        getItem: (key) => (key === THEME_STORAGE_KEY ? "light" : null),
      }),
    ).toBe("light");
    expect(
      getStoredTheme({
        getItem: (key) => (key === THEME_STORAGE_KEY ? "dark" : null),
      }),
    ).toBe("dark");
    expect(
      getStoredTheme({
        getItem: (key) => (key === THEME_CHOICE_STORAGE_KEY ? "system" : null),
      }),
    ).toBe("system");
  });

  it("falls back to light for invalid or unavailable storage", () => {
    expect(
      getStoredTheme({
        getItem: () => "invalid",
      }),
    ).toBe("light");
    expect(
      getStoredTheme({
        getItem: () => {
          throw new Error("storage unavailable");
        },
      }),
    ).toBe("light");
  });

  it("updates the root theme without other navigation state", () => {
    window.history.replaceState({}, "", "/pipeline");
    applyTheme("dark");

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(window.location.pathname).toBe("/pipeline");
  });

  it("persists transitions and tolerates unavailable storage", () => {
    const setItem = vi.fn();
    persistTheme("dark", { setItem });

    expect(setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, "dark");

    persistTheme("light", {
      setItem: () => {
        throw new Error("storage unavailable");
      },
    });
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("resolves all chart token consumers for either mode", () => {
    const root = document.documentElement;
    root.style.setProperty("--chart-information", "#118ab2");
    root.style.setProperty("--chart-won", "#06d6a0");
    root.style.setProperty("--chart-lost", "#ef476f");
    root.style.setProperty("--chart-text", "#5d7380");
    root.style.setProperty("--chart-tooltip", "#ffffff");
    root.style.setProperty("--chart-grid", "#d7e0e3");

    const colors = getThemeChartColors(root);
    expect(Object.values(colors).every((value) => value.length > 0)).toBe(true);
  });
});
