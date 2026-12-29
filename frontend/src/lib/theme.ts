export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "accountable-theme";

export function getStoredTheme(
  storage: Pick<Storage, "getItem"> | null,
): Theme {
  if (!storage) return "light";

  try {
    const storedTheme = storage.getItem(THEME_STORAGE_KEY);
    return storedTheme === "dark" || storedTheme === "light"
      ? storedTheme
      : "light";
  } catch {
    return "light";
  }
}

export function initializeTheme(
  storage: Pick<Storage, "getItem"> | null = window.localStorage,
): Theme {
  const theme = getStoredTheme(storage);
  applyTheme(theme);
  return theme;
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

export function persistTheme(
  theme: Theme,
  storage: Pick<Storage, "setItem"> | null = window.localStorage,
): void {
  applyTheme(theme);

  try {
    storage?.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // The selected theme still applies for the current session.
  }
}

export function getThemeChartColors(
  root: Pick<HTMLElement, "style"> & {
    getPropertyValue?: (name: string) => string;
  } = document.documentElement,
): Record<
  "information" | "won" | "lost" | "text" | "tooltip" | "grid",
  string
> {
  const getProperty = (name: string) =>
    typeof root.getPropertyValue === "function"
      ? root.getPropertyValue(name).trim()
      : root.style.getPropertyValue(name).trim();

  return {
    information: getProperty("--chart-information"),
    won: getProperty("--chart-won"),
    lost: getProperty("--chart-lost"),
    text: getProperty("--chart-text"),
    tooltip: getProperty("--chart-tooltip"),
    grid: getProperty("--chart-grid"),
  };
}
