import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { loadProfileLocale } from "./preferences";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export type AuthConfig =
  | { mode: "test"; users: AuthUser[] }
  | { mode: "supabase"; url: string; publishable_key: string };

type AuthContextValue = {
  config: AuthConfig | null;
  configError: string | null;
  user: AuthUser | null;
  signInTest: (user: AuthUser) => void;
  signInSupabase: (email: string, password: string) => Promise<void>;
  signOut: () => void;
};

const TEST_SESSION_KEY = "accountable-test-session";
const SUPABASE_SESSION_KEY = "accountable-supabase-session";
const AuthContext = createContext<AuthContextValue | null>(null);

export function getAuthAuthorization(): string | null {
  const testSession = sessionStorage.getItem(TEST_SESSION_KEY);
  if (testSession) {
    try {
      const user = JSON.parse(testSession) as AuthUser;
      return `Bearer test:${user.id}:${user.name}`;
    } catch {
      sessionStorage.removeItem(TEST_SESSION_KEY);
    }
  }
  const supabaseSession = sessionStorage.getItem(SUPABASE_SESSION_KEY);
  if (supabaseSession) {
    try {
      const session = JSON.parse(supabaseSession) as { access_token?: string };
      return session.access_token ? `Bearer ${session.access_token}` : null;
    } catch {
      sessionStorage.removeItem(SUPABASE_SESSION_KEY);
    }
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<AuthConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    if (user) void loadProfileLocale();
  }, [user]);

  useEffect(() => {
    let active = true;
    void fetch("/api/auth/config")
      .then(async (response) => {
        const body = (await response.json()) as
          AuthConfig | { detail?: string };
        if (!response.ok) {
          throw new Error(
            "detail" in body && body.detail
              ? body.detail
              : "Unable to load sign-in configuration.",
          );
        }
        return body as AuthConfig;
      })
      .then((nextConfig) => {
        if (!active) return;
        setConfig(nextConfig);
        if (nextConfig.mode === "test") {
          sessionStorage.removeItem(SUPABASE_SESSION_KEY);
          const testSession = sessionStorage.getItem(TEST_SESSION_KEY);
          if (testSession) {
            try {
              setUser(JSON.parse(testSession) as AuthUser);
            } catch {
              sessionStorage.removeItem(TEST_SESSION_KEY);
            }
          }
          return;
        }

        sessionStorage.removeItem(TEST_SESSION_KEY);
        const supabaseSession = sessionStorage.getItem(SUPABASE_SESSION_KEY);
        if (supabaseSession) {
          try {
            const session = JSON.parse(supabaseSession) as {
              access_token: string;
              user: AuthUser;
            };
            setUser(session.user);
          } catch {
            sessionStorage.removeItem(SUPABASE_SESSION_KEY);
          }
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setConfigError(
          error instanceof Error
            ? error.message
            : "Unable to load sign-in configuration.",
        );
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => setUser(null);
    window.addEventListener("accountable-unauthorized", handleUnauthorized);
    return () =>
      window.removeEventListener(
        "accountable-unauthorized",
        handleUnauthorized,
      );
  }, []);

  const signInTest = useCallback((nextUser: AuthUser) => {
    sessionStorage.setItem(TEST_SESSION_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const signInSupabase = useCallback(
    async (email: string, password: string) => {
      if (!config || config.mode !== "supabase") {
        throw new Error("Supabase authentication is unavailable");
      }
      const response = await fetch(
        `${config.url}/auth/v1/token?grant_type=password`,
        {
          method: "POST",
          headers: {
            apikey: config.publishable_key,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        },
      );
      if (!response.ok) throw new Error("Invalid email or password");
      const session = (await response.json()) as {
        access_token: string;
        refresh_token?: string;
        user: {
          id: string;
          email?: string;
          user_metadata?: { full_name?: string; name?: string };
        };
      };
      const nextUser: AuthUser = {
        id: session.user.id,
        name:
          session.user.user_metadata?.full_name ||
          session.user.user_metadata?.name ||
          session.user.email ||
          "Accountable user",
        email: session.user.email || email,
      };
      sessionStorage.setItem(
        SUPABASE_SESSION_KEY,
        JSON.stringify({ ...session, user: nextUser }),
      );
      setUser(nextUser);
    },
    [config],
  );

  const signOut = useCallback(() => {
    sessionStorage.removeItem(TEST_SESSION_KEY);
    sessionStorage.removeItem(SUPABASE_SESSION_KEY);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ config, configError, user, signInTest, signInSupabase, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
