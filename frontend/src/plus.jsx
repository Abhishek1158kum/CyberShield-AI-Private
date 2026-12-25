import React, { useState } from "react";
import { motion } from "motion/react";
import {
  Award,
  SlidersHorizontal,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { Wordmark } from "./security";
import { ShieldScene } from "./depth";
import { Background } from "./effects";
import "./plus.css";

export function Welcome({ start, preview=false }) {
  return (
    <main className="welcome">
      <Background />
      <header>
        <Wordmark />
        <button className="secondary" onClick={start}>
          {preview ? "Try the tools" : "Sign in"}
        </button>
      </header>
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div>
          <small>PHISHING DEFENSE</small>
          <h1>
            Check before
            <br />
            you <em>click.</em>
          </h1>
          <p>
            {preview ? "Practice spotting deceptive links, decode QR codes and test your phishing awareness. These tools run in your browser." : "Inspect suspicious links, messages and QR codes. See the warning signs and decide what to do next."}
          </p>
          <button className="primary" onClick={start}>
            {preview ? "Explore browser demo" : "Open workspace"} <ArrowRight size={18} />
          </button>
        </div>
        <div className="sentinel">
          <ShieldScene busy={false} />
        </div>
      </motion.section>
      <footer>
        {[
          "Check links without visiting them",
          preview ? "Explore a simulated threat globe" : "Explore recent ransomware reports",
          preview ? "Download a sample report" : "Download a private PDF report",
        ].map((t) => (
          <span key={t}>
            <ShieldCheck size={20} />
            {t}
          </span>
        ))}
      </footer>
    </main>
  );
}
const labels = {
  stats: "Risk totals",
  risk: "Risk distribution",
  trend: "Scan trends",
  map: "Threat globe",
  history: "Recent activity",
};
export function useWidgets(user) {
  const key = "cs-layout-" + user;
  const [hidden, set] = useState(() => {
    try {
      let v = JSON.parse(localStorage.getItem(key));
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  });
  function save(v) {
    set(v);
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {}
  }
  return [
    (k) => !hidden.includes(k),
    <details className="layout-choice">
      <summary className="secondary">
        <SlidersHorizontal size={15} /> Customize dashboard
      </summary>
      <div>
        {Object.entries(labels).map(([k, l]) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={!hidden.includes(k)}
              onChange={() =>
                save(
                  hidden.includes(k)
                    ? hidden.filter((x) => x !== k)
                    : [...hidden, k],
                )
              }
            />
            {l}
          </label>
        ))}
        <button className="secondary" onClick={() => save([])}>
          Reset layout
        </button>
      </div>
    </details>,
  ];
}
export function Profile({ session, scans, navigate }) {
  const personal = scans.filter((s) => !s.demo),
    types = new Set(personal.map((s) => s.kind));
  let answers = [];
  try {
    answers = JSON.parse(
      localStorage.getItem(
        "cyber-practice-" + (session?.user?.id || "local"),
      ) || "[]",
    );
  } catch {}
  const achievements = [
    ["First check", "Save a non-demo scan", personal.length >= 1],
    ["Across channels", "Check a URL, an email and an SMS", types.size >= 3],
    [
      "Security practice",
      "Finish all five quiz questions",
      answers?.length >= 5,
    ],
    ["Ten checks", "Save ten non-demo scans", personal.length >= 10],
  ];
  return (
    <section className="panel extra add-on">
      <small>YOUR WORKSPACE</small>
      <h2>{session?.user?.email || "Local profile"}</h2>
      <p>
        {personal.length} saved {personal.length===1?"check":"checks"} ·{" "}
        {achievements.filter((a) => a[2]).length} of 4 achievements earned
      </p>
      <div className="awards">
        {achievements.map(([name, hint, done]) => (
          <article key={name} className={done ? "earned" : ""}>
            <Award />
            <strong>{name}</strong>
            <span>{hint}</span>
            <small>{done ? "Earned" : "In progress"}</small>
          </article>
        ))}
      </div>
      <p>
        Based on saved scans and quiz progress in this browser. Removing scans
        or resetting the quiz can change your badges.
      </p>
      <button className="secondary" onClick={() => navigate("learn")}>
        Practice awareness <ArrowRight size={16} />
      </button>
    </section>
  );
}
export function Breaches({ api, session }) {
  const [q, edit] = useState(""),
    [catalog, save] = useState(null),
    [matches, set] = useState(null),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  async function lookup(personal) {
    wait(true);
    warn("");
    set(null);
    try {
      if (personal)
        set((await api("/breaches/me", { method: "POST" })).matches);
      else save(await api("/breaches"));
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const term = q.trim().toLowerCase();
  const rows =
    catalog && term
      ? catalog.items
          .filter((r) =>
            [r.Title, r.Domain].some((t) => t?.toLowerCase().includes(term)),
          )
          .sort((a, b) => b.BreachDate.localeCompare(a.BreachDate))
      : null;
  return (
    <section className="panel extra add-on">
      <h2>Service breach history</h2>
      <p>
        Search the public Have I Been Pwned catalog. Your search stays here. A
        service breach alone cannot tell you if your account was affected.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookup(false);
        }}
      >
        <input
          className="field"
          aria-label="Service name or domain"
          placeholder="Service name or domain"
          value={q}
          onChange={(e) => edit(e.target.value)}
          required
        />
        <button className="primary" disabled={busy || !term}>
          Search catalog
        </button>
      </form>
      {rows && (
        <>
          <p>
            {rows.length} {rows.length===1?"match":"matches"} · {catalog.stale ? "Saved copy" : "Retrieved"}{" "}
            {new Date(catalog.asOf).toLocaleString()}
          </p>
          {rows.slice(0, 10).map((r) => (
            <article key={r.Title + r.BreachDate}>
              <b>
                {r.Title} · {r.BreachDate}
              </b>
              <p>
                {r.Domain} — {r.DataClasses?.join(", ")}
              </p>
            </article>
          ))}
          {rows.length > 10 && <p>Showing the ten most recent matches.</p>}
        </>
      )}
      <hr />
      <h2>Personal exposure</h2>
      <p>
        Checking sends your verified account email to Have I Been Pwned. Results
        stay out of scan history. Requires a configured HIBP subscription.
      </p>
      {session && (
        <button
          disabled={busy}
          className="secondary"
          onClick={() => lookup(true)}
        >
          Send my email and check
        </button>
      )}
      {busy && <p role="status">Checking…</p>}
      {error && <p role="alert">{error}</p>}
      {matches && (
        <p role="status">
          {matches.length
            ? matches.join(", ")
            : "No listed matches returned. This cannot rule out exposure."}
        </p>
      )}
      <p>
        <a href="https://haveibeenpwned.com/" target="_blank" rel="noreferrer">
          Check directly on Have I Been Pwned ↗
        </a>
      </p>
    </section>
  );
}
