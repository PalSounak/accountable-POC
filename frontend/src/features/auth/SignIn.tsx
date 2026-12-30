import { useState, type FormEvent } from "react";
import { useAuth } from "../../lib/auth";

export default function SignIn() {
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
          : "Unable to sign in",
      );
    }
  };

  if (!config) {
    if (configError) {
      return (
        <main className="sign-in-page">
          <section className="sign-in-panel">
            <span className="brand-mark">A</span>
            <h1>Sign in to Accountable</h1>
            <p className="sign-in-error" role="alert">
              {configError}
            </p>
          </section>
        </main>
      );
    }
    return <div className="loading-grid" aria-label="Loading" />;
  }

  return (
    <main className="sign-in-page">
      <form className="sign-in-panel" onSubmit={submitSupabase}>
        <span className="brand-mark">A</span>
        <h1>Sign in to Accountable</h1>
        {config.mode === "test" ? (
          <>
            <p>Choose a teammate for this local session.</p>
            <div className="sign-in-users">
              {config.users.map((user) => (
                <button
                  type="button"
                  className="button primary"
                  key={user.id}
                  onClick={() => signInTest(user)}
                >
                  Continue as {user.name}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            {error && <p className="sign-in-error">{error}</p>}
            <button className="button primary" type="submit">
              Sign in
            </button>
          </>
        )}
      </form>
    </main>
  );
}
