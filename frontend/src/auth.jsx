import { Welcome } from "./plus";
import { SecurityVisual, Wordmark } from "./security.jsx";
import { motion, useReducedMotion } from "motion/react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  ArrowRight,
  LockKeyhole,
  ShieldCheck,
  RefreshCw,
  CircleAlert,
  Mail,
} from "lucide-react";

export function AuthGate({ children, request }) {
  const [config, setConfig] = useState(null);
  const [client, setClient] = useState(null);
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    let subscription;
    request("/config")
      .then(async (next) => {
        if (!alive) return;
        if (typeof next?.supabase?.required !== "boolean")
          throw new Error("Invalid API configuration");
        if (import.meta.env.VITE_API_ORIGIN && !next.supabase.required) {
          setError("This hosted API has sign-in disabled. Configure Supabase on the server before connecting.");
          setReady(true);
          return;
        }
        setConfig(next);
        if (!next.supabase.required) {
          setReady(true);
          return;
        }
        if (!next.supabase.configured) {
          setError(
            "Supabase is not fully configured. Add its project URL and publishable key to cyber-shield/.env, then restart the backend.",
          );
          setReady(true);
          return;
        }
        const auth = createClient(
          next.supabase.url,
          next.supabase.publishable_key,
          {
            auth: {
              persistSession: true,
              autoRefreshToken: true,
              detectSessionInUrl: true,
            },
          },
        );
        setClient(auth);
        subscription = auth.auth.onAuthStateChange((_event, value) => {
          if (alive) {
            setSession(value);
            setReady(true);
          }
        }).data.subscription;
        const { data, error: authError } = await auth.auth.getSession();
        if (alive) {
          if (authError)
            setError("Unable to restore your session. Sign in again.");
          setSession(data?.session || null);
          setReady(true);
        }
      })
      .catch(() => {
        if (alive) {
          setError(
            import.meta.env.VITE_API_ORIGIN
              ? "Cannot load the hosted API. Check /api/config on your API host and the allowed frontend origin, then retry."
              : "Cannot reach the CyberShield backend. Start or restart it and try again.",
          );
          setReady(true);
        }
      });
    return () => {
      alive = false;
      subscription?.unsubscribe();
    };
  }, []);
  if (!ready)
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <ShieldCheck size={36} />
          <h1>Connecting to CyberShield</h1>
          <p>Checking your analysis engine and workspace.</p>
        </div>
      </div>
    );
  if (!config || (config.supabase.required && !config.supabase.configured))
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <CircleAlert size={34} />
          <h1>Connection required</h1>
          <p>{error}</p>
          <button className="primary" onClick={() => window.location.reload()}>
            <RefreshCw size={16} /> Retry connection
          </button>
        </div>
      </div>
    );
  if (config.supabase.required && !session)
    return <AuthForm client={client} initialError={error} />;
  return children({
    config,
    session,
    signOut: client
      ? async () => {
          const { error: err } = await client.auth.signOut();
          if (err) throw err;
        }
      : null,
  });
}

function AuthForm({ client, initialError }) {
  const [welcome, showWelcome] = useState(
    !initialError && !location.hash.startsWith("#review="),
  );
  const [visible, setVisible] = useState(false);
  const reduced = useReducedMotion();
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError || "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const credentials = { email: email.trim(), password };
      if (mode === "signup") {
        const { data, error: err } = await client.auth.signUp({
          ...credentials,
          options: { emailRedirectTo: window.location.origin + window.location.pathname },
        });
        if (err) throw err;
        if (!data.session)
          setMessage("Check your inbox to confirm your email, then sign in.");
      } else {
        const { error: err } =
          await client.auth.signInWithPassword(credentials);
        if (err) throw err;
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setBusy(false);
      setVisible(false);
    }
  }

  const signup = mode === "signup";
  function switchMode() {
    setMode(signup ? "signin" : "signup");
    setPassword("");
    setVisible(false);
    setError("");
    setMessage("");
  }
  if (welcome) return <Welcome start={() => showWelcome(false)} />;
  return (
    <div className="entry">
      <SecurityVisual />
      <section className="access">
        <Wordmark />
        <button
          type="button"
          className="back-home"
          onClick={() => showWelcome(true)}
        >
          Back to introduction
        </button>
        <motion.div
          className="credentials"
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <motion.h1
            key={mode}
            initial={reduced ? false : { opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
          >
            {signup ? "Create your account" : "Welcome back"}
          </motion.h1>
          <p>
            {signup
              ? "Get started with your private security workspace."
              : "Sign in to your CyberShield AI workspace."}
          </p>
          <form onSubmit={submit} aria-busy={busy}>
            <label htmlFor="login-email">Email address</label>
            <div className="input-wrap">
              <Mail size={19} />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <label htmlFor="login-password">Password</label>
            <div className="input-wrap">
              <LockKeyhole size={19} />
              <input
                id="login-password"
                type={visible ? "text" : "password"}
                required
                minLength={signup ? 6 : undefined}
                autoComplete={signup ? "new-password" : "current-password"}
                placeholder={
                  signup ? "At least 6 characters" : "Enter your password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                className="icon-button"
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}
            {message && (
              <div className="demo-notice" role="status">
                {message}
              </div>
            )}
            <motion.button
              whileTap={reduced ? {} : { scale: 0.985 }}
              className="primary auth-submit"
              disabled={busy}
              type="submit"
            >
              {busy ? (
                <>
                  <LoaderCircle className="spinner" size={18} />
                  Please wait…
                </>
              ) : (
                <>
                  {signup ? "Create account" : "Sign in"}
                  <ArrowRight size={19} />
                </>
              )}
            </motion.button>
          </form>
          <div className="switch-mode">
            {signup ? "Already have an account?" : "Don’t have an account?"}{" "}
            <button
              disabled={busy}
              type="button"
              className="text-button"
              onClick={switchMode}
            >
              {signup ? "Sign in" : "Create account"}
            </button>
          </div>
        </motion.div>
        <div className="access-foot">
          <LockKeyhole size={14} /> Secured by Supabase Auth
        </div>
      </section>
    </div>
  );
}
