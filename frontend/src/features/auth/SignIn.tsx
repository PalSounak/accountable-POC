import { useState, type FormEvent } from "react";
import { useAuth } from "../../lib/auth";
import { useTranslation } from "react-i18next";
import LocaleSelector from "../../components/LocaleSelector";

export default function SignIn() {
  const { t } = useTranslation();
  const { config, configError, signInTest, signInSupabase } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submitSupabase = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      await signInSupabase(email, password);
    } catch (signInError) {
      setError(
        signInError instanceof Error
          ? signInError.message
          : t("auth.unableToSignIn"),
      );
    }
  };

  if (!config) {
    if (configError) {
      return (
        <main className="sign-in-page">
          <section className="sign-in-panel">
            <span className="brand-mark">A</span>
            <h1>{t("auth.signInTitle")}</h1>
            <LocaleSelector />
            <p className="sign-in-error" role="alert">
              {configError}
            </p>
          </section>
        </main>
      );
    }
    return <div className="loading-grid" aria-label={t("app.loading")} />;
  }

  return (
    <main className="sign-in-page">
      <form className="sign-in-panel" onSubmit={submitSupabase}>
        <span className="brand-mark">A</span>
        <h1>{t("auth.signInTitle")}</h1>
        <LocaleSelector />
        {config.mode === "test" ? (
          <>
            <p>{t("auth.chooseTeammate")}</p>
            <div className="sign-in-users">
              {config.users.map((user) => (
                <button
                  type="button"
                  className="button primary"
                  key={user.id}
                  onClick={() => signInTest(user)}
                >
                  {t("auth.continueAs", { name: user.name })}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <label>
              {t("auth.email")}
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && event.nativeEvent.isComposing)
                    event.preventDefault();
                }}
                required
              />
            </label>
            <label>
              {t("auth.password")}
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && event.nativeEvent.isComposing)
                    event.preventDefault();
                }}
                required
              />
            </label>
            {error && <p className="sign-in-error">{error}</p>}
            <button className="button primary" type="submit">
              {t("auth.signIn")}
            </button>
          </>
        )}
      </form>
    </main>
  );
}
