import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Users,
  Handshake,
  Columns3,
  Search,
} from "lucide-react";
import AppRoutes from "./router";
import { persistTheme, type ThemeChoice } from "../lib/theme";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import SignIn from "../features/auth/SignIn";
import { useTranslation } from "react-i18next";
import LocaleSelector from "../components/LocaleSelector";

const navigation = [
  { to: "/dashboard", labelKey: "navigation.dashboard", icon: LayoutDashboard },
  {
    to: "/organizations",
    labelKey: "navigation.organizations",
    icon: Building2,
  },
  { to: "/contacts", labelKey: "navigation.contacts", icon: Users },
  { to: "/deals", labelKey: "navigation.deals", icon: Handshake },
  { to: "/pipeline", labelKey: "navigation.pipeline", icon: Columns3 },
];

export default function App() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>(
    () =>
      (localStorage.getItem(
        "accountable-theme-choice",
      ) as ThemeChoice | null) ?? "light",
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<
    Array<{
      id: number;
      name: string;
      kind: "organization" | "contact" | "deal";
    }>
  >([]);

  const chooseTheme = (choice: ThemeChoice) => {
    setThemeChoice(choice);
    persistTheme(choice);
  };

  const updateSearch = async (value: string) => {
    setSearch(value);
    if (!value.trim()) {
      setResults([]);
      return;
    }
    setResults(await api(`/search?q=${encodeURIComponent(value)}`));
  };

  if (!user) return <SignIn />;

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">A</span>
          <span>Accountable</span>
        </div>
        <nav aria-label={t("app.primaryNavigation")}>
          {navigation.map(({ to, labelKey, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `nav-item${isActive ? " active" : ""}`
              }
            >
              <Icon size={18} aria-hidden="true" />
              <span>{t(labelKey)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <strong>{t("app.sharedCrm")}</strong>
          <span>{user.name}</span>
        </div>
      </aside>
      <main className="main-content">
        <header className="top-bar">
          <div className="global-search">
            <Search size={16} aria-hidden="true" />
            <input
              aria-label={t("app.searchRecords")}
              value={search}
              onChange={(event) => void updateSearch(event.target.value)}
              placeholder={t("app.searchPlaceholder")}
            />
            {search && (
              <div className="search-results">
                {results.length === 0 ? (
                  <span>{t("app.noResults")}</span>
                ) : (
                  results.map((result) => (
                    <button
                      type="button"
                      key={`${result.kind}-${result.id}`}
                      onClick={() => {
                        setSearch("");
                        setResults([]);
                        navigate(`/${result.kind}s/${result.id}`);
                      }}
                    >
                      <strong>{result.name}</strong>
                      <span>{t(`common.${result.kind}`)}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="user-menu">
            <button
              type="button"
              className="initials-button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={t("app.openMenu", { name: user.name })}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {initials}
            </button>
            {menuOpen && (
              <div className="user-menu-panel" role="menu">
                <strong>{user.name}</strong>
                <span>{t("app.theme")}</span>
                {(["light", "dark", "system"] as ThemeChoice[]).map(
                  (choice) => (
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={themeChoice === choice}
                      key={choice}
                      onClick={() => chooseTheme(choice)}
                    >
                      {t(`theme.${choice}`)}
                    </button>
                  ),
                )}
                <LocaleSelector signedIn />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    signOut();
                  }}
                >
                  {t("app.signOut")}
                </button>
              </div>
            )}
          </div>
        </header>
        <AppRoutes />
      </main>
    </div>
  );
}
