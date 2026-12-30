export type ThemeChoice = "light" | "dark" | "system";
export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "accountable-theme";
export const THEME_CHOICE_STORAGE_KEY = "accountable-theme-choice";

export function getStoredTheme(
  storage: Pick<Storage, "getItem"> | null,
): ThemeChoice {
  if (!storage) return "light";

  try {
    const choice = storage.getItem(THEME_CHOICE_STORAGE_KEY);
    if (choice === "dark" || choice === "light" || choice === "system") {
      return choice;
    }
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
): ThemeChoice {
  const choice = getStoredTheme(storage);
  applyTheme(resolveTheme(choice));
  if (
    choice === "system" &&
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function"
  ) {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener?.("change", () => {
      if (getStoredTheme(window.localStorage) === "system") {
        applyTheme(resolveTheme("system"));
      }
    });
  }
  return choice;
}

export function resolveTheme(choice: ThemeChoice): Theme {
  if (choice === "system") {
    return typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return choice;
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

export function persistTheme(
  choice: ThemeChoice,
  storage: Pick<Storage, "setItem"> | null = window.localStorage,
): void {
  applyTheme(resolveTheme(choice));
  if (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function"
  ) {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.onchange = () => {
      const currentChoice = getStoredTheme(window.localStorage);
      if (currentChoice === "system") applyTheme(resolveTheme("system"));
    };
  }

  try {
    storage?.setItem(THEME_CHOICE_STORAGE_KEY, choice);
    storage?.setItem(THEME_STORAGE_KEY, resolveTheme(choice));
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
