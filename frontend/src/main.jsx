import { Profile, Breaches, useWidgets } from "./plus";
import { UserCircle, Database } from "lucide-react";
import React, { useEffect, useState } from "react";
import { Input } from "./ui/Input";
import { useReducedMotion } from "motion/react";
const SplitText = React.lazy(() => import("./ui/SplitText"));
function PageTitle({ title }) {
  const plain = <h1>{title}</h1>;
  return useReducedMotion() ? (
    plain
  ) : (
    <Suspense fallback={plain}>
      <SplitText
        text={title}
        tag="h1"
        textAlign="left"
        delay={24}
        duration={0.52}
        trigger="load"
        splitType="words"
        rootMargin="0px"
        effect="blur"
      />
    </Suspense>
  );
}
// Local adaptation of Aceternity UI Spotlight for the overview panel.
function Spotlight({ fill = "#53eacb" }) {
  return (
    <svg
      className="hero-spotlight"
      aria-hidden="true"
      viewBox="0 0 1000 240"
      preserveAspectRatio="none"
    >
      <defs>
        <filter id="shield-light" x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="36" />
        </filter>
      </defs>
      <ellipse
        cx="640"
        cy="48"
        rx="425"
        ry="47"
        transform="rotate(-26 640 48)"
        fill={fill}
        filter="url(#shield-light)"
      />
    </svg>
  );
}
import { lazy, Suspense } from "react";
import {
  Moon,
  Sun,
  Command,
  PanelLeft,
  MessagesSquare,
  QrCode,
  MessageSquare,
  GraduationCap,
  Globe,
  FileKey,
  Key,
} from "lucide-react";
import { Background, Palette, pdf } from "./effects.jsx";
import {
  Chat,
  HashTool,
  Learn,
  QR,
  Strength,
  Trend,
  Counter,
} from "./workspace.jsx";
const GlobeView = lazy(() => import("./globe.jsx"));
import { ShieldScene, DepthCard } from "./depth.jsx";
import { Wordmark } from "./security.jsx";
import { motion, MotionConfig } from "motion/react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CircleAlert,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Clock3,
  ExternalLink,
  FileSearch,
  Globe2,
  History,
  Info,
  LayoutDashboard,
  LockKeyhole,
  Mail,
  Menu,
  ScanLine,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import "./styles.css";
import "./refresh.css";
import "./suite.css";
import { AuthGate } from "./auth.jsx";
import { Sparkles, LogOut, KeyRound, RefreshCw } from "lucide-react";

const levels = ["critical", "high", "medium", "low"];
const colors = {
  critical: "#fb647d",
  high: "#ff9969",
  medium: "#e9c36a",
  low: "#43d4a3",
};
const formatDate = (value) =>
  new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const apiOrigin = (import.meta.env.VITE_API_ORIGIN || "").trim().replace(/\/+$/, "");
const previewOnly = !apiOrigin && (
  import.meta.env.MODE === "pages" ||
  (import.meta.env.PROD && window.location.hostname.endsWith(".vercel.app"))
);
const PagesPreview = React.lazy(() => import("./PagesPreview.jsx"));

async function fetchApi(path, options = {}, token = null) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const resp = await fetch(apiOrigin + "/api" + path, { ...options, headers });
  if (!resp.ok) {
    let detail;
    try {
      detail = (await resp.json()).detail;
    } catch {
      /* response may not be JSON */
    }
    throw new Error(
      typeof detail === "string" ? detail : `Request failed (${resp.status}).`,
    );
  }
  return resp.json();
}
function Risk({ value }) {
  return (
    <span className={`risk risk-${value}`}>
      <i />
      {value}
    </span>
  );
}
function Brand() {
  return (
    <div className="brand">
      <div className="brand-icon">
        <ShieldCheck size={26} strokeWidth={2.1} />
      </div>
      <div>
        <strong>
          CyberShield<span> AI</span>
        </strong>
        <small>THREAT INTELLIGENCE</small>
      </div>
    </div>
  );
}
function download(report) {
  const blob = new Blob([JSON.stringify(report, null, 2)], {
    type: "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `cybershield-${Array.isArray(report) ? "history" : report.id.slice(0, 8)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function ProviderState({ configured }) {
  return (
    <span className={`provider-state ${configured ? "configured" : ""}`}>
      <i />
      {configured ? "Configured" : "Not configured"}
    </span>
  );
}
function ProviderFindings({ report }) {
  return (
    <>
      {report.virustotal && (
        <div className="provider-result">
          <div className="provider-title">
            <Globe2 size={18} />
            <h3>VirusTotal reputation</h3>
            <span className="provider-tag">Origin only</span>
          </div>
          <p>{report.virustotal.message}</p>
          {report.virustotal.status === "found" && (
            <>
              <div className="vt-counts">
                {[
                  "malicious",
                  "suspicious",
                  "harmless",
                  "undetected",
                  "timeout",
                ].map((name) => (
                  <div key={name} className={"vt-" + name}>
                    <strong>{report.virustotal.counts[name]}</strong>
                    <span>{name}</span>
                  </div>
                ))}
              </div>
              {report.virustotal.last_analysis_date && (
                <small>
                  Report date:{" "}
                  {new Date(
                    report.virustotal.last_analysis_date * 1000,
                  ).toLocaleString()}
                </small>
              )}
            </>
          )}
        </div>
      )}
      {report.gemini && (
        <div className="provider-result">
          <div className="provider-title">
            <Sparkles size={18} />
            <h3>Gemini explanation</h3>
            {report.gemini.model && (
              <span className="provider-tag">{report.gemini.model}</span>
            )}
          </div>
          <p>{report.gemini.message}</p>
          {report.gemini.text && (
            <div className="ai-output">{report.gemini.text}</div>
          )}
        </div>
      )}
    </>
  );
}
function App({ config, session, signOut }) {
  const api = (path, options = {}) =>
    fetchApi(path, options, session?.access_token);
  const [useGemini, setUseGemini] = useState(false);
  const [useVT, setUseVT] = useState(false);
  const [show, controls] = useWidgets(session?.user?.id || "local");
  const [page, setPage] = useState("dashboard");
  const [kind, setKind] = useState("url");
  const [expected, expectDomain] = useState("");
  const [content, setContent] = useState("");
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [stage, setStage] = useState("");
  const busy = Boolean(stage);
  const [demoBusy, setDemoBusy] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [info, setInfo] = useState(false);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("cs-theme") || "dark",
  );
  const [collapsed, collapse] = useState(false),
    [palette, openPalette] = useState(false),
    [chat, openChat] = useState(null),
    [toast, notify] = useState("");
  const [qr, setQr] = useState(false);
  function themeChange() {
    const t = theme === "dark" ? "light" : "dark";
    setTheme(t);
    localStorage.setItem("cs-theme", t);
  }
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => notify(""), 3400);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    if (!location.hash.startsWith("#review=")) return;
    try {
      const u = new URL(decodeURIComponent(location.hash.slice(8)));
      if (["https:", "http:"].includes(u.protocol)) {
        setPage("url");
        setContent(u.origin);
        notify("Origin ready for review");
      }
    } catch {}
    history.replaceState(null, "", location.pathname);
  }, []);
  const refresh = async () => {
    setLoading(true);
    try {
      const data = await api("/scans");
      setScans(data);
      setConnected(true);
    } catch (e) {
      setConnected(false);
      setError(
        e.message ||
          "Cannot connect to the scan API. Start the backend and refresh.",
      );
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openPalette((v) => !v);
      }
      if (e.key === "Escape") {
        openPalette(false);
        openChat(null);
        setSelected(null);
        setInfo(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const navigate = (next) => {
    setPage(next);
    setMobileOpen(false);
    setError("");
    setQr(next === "qr");
    setFilter("all");
    setQuery("");
    if (["url", "email", "sms", "qr"].includes(next)) {
      setKind(next === "qr" ? "url" : next);
      setContent("");
      expectDomain("");
      setUseGemini(false);
      setUseVT(false);
    }
  };
  const switchKind = (next) => {
    setQr(next === "qr");
    setKind(next === "qr" ? "url" : next);
    setContent("");
    expectDomain("");
    setUseGemini(false);
    setUseVT(false);
    setError("");
    if (page !== "dashboard") setPage(next);
  };
  const runScan = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setStage(
      "Checking " +
        kind.toUpperCase() +
        (useGemini || useVT ? " with selected providers…" : " locally…"),
    );
    setError("");
    try {
      const result = await api("/scans", {
        method: "POST",
        body: JSON.stringify({
          kind,
          content,
          expected_domain: kind === "url" ? expected.trim() : "",
          use_gemini: useGemini && config.gemini.configured,
          use_virustotal:
            kind === "url" && useVT && config.virustotal.configured,
        }),
      });
      setStage("Scan saved. Updating history…");
      setSelected(result);
      notify("Scan saved · " + result.risk + " risk");
      setContent("");
      expectDomain("");
      setUseGemini(false);
      setUseVT(false);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setStage("");
    }
  };
  const loadDemo = async () => {
    setDemoBusy(true);
    setError("");
    try {
      await api("/demo", { method: "POST" });
      notify("Demo reports loaded");
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setDemoBusy(false);
    }
  };
  const remove = async (report) => {
    if (!window.confirm("Delete this scan from local history?")) return;
    try {
      await api("/scans/" + report.id, { method: "DELETE" });
      setSelected(null);
      notify("Report deleted");
      await refresh();
    } catch (e) {
      setError(e.message);
    }
  };
  const counts = Object.fromEntries(
    levels.map((level) => [
      level,
      scans.filter((s) => s.risk === level).length,
    ]),
  );
  const demoCount = scans.filter((s) => s.demo).length;
  const highCount = counts.critical + counts.high;
  const stats = [
    {
      label: "Total scans",
      value: scans.length,
      icon: ScanLine,
      tone: "blue",
      sub: `${scans.filter((s) => s.kind === "url").length} URLs · ${scans.filter((s) => s.kind === "email").length} emails · ${scans.filter((s) => s.kind === "sms").length} SMS`,
    },
    {
      label: "High risk",
      value: highCount,
      icon: ShieldAlert,
      tone: "red",
      sub: `${counts.critical} critical · ${counts.high} high`,
    },
    {
      label: "Medium risk",
      value: counts.medium,
      icon: CircleAlert,
      tone: "amber",
      sub: "Requires further review",
    },
    {
      label: "Low risk",
      value: counts.low,
      icon: ShieldCheck,
      tone: "green",
      sub: "Few detected signals",
    },
  ];
  const filtered = scans.filter(
    (s) =>
      (filter === "all" ||
        s.risk === filter ||
        (filter === "priority" && ["critical", "high"].includes(s.risk))) &&
      (s.target + " " + s.kind + " " + s.risk)
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const nav = [
    ["dashboard", LayoutDashboard, "Overview"],
    ["url", Globe2, "URL scanner"],
    ["email", Mail, "Email scanner"],
    ["sms", MessageSquare, "SMS scanner"],
    ["qr", QrCode, "QR scanner"],
    ["hash", FileKey, "File reputation"],
    ["history", History, "Scan history"],
    ["globe", Globe, "Threat globe"],
    ["breaches", Database, "Breach checker"],
    ["profile", UserCircle, "My profile"],
    ["learn", GraduationCap, "Awareness quiz"],
    ["password", Key, "Password strength"],
  ];
  const title =
    page === "dashboard"
      ? "Threat overview"
      : nav.find((n) => n[0] === page)?.[2];
  let running = 0;
  const chart = scans.length
    ? `conic-gradient(${levels
        .filter((l) => counts[l] > 0)
        .map((l) => {
          const start = running;
          running += (counts[l] / scans.length) * 100;
          return `${colors[l]} ${start}% ${running}%`;
        })
        .join(",")})`
    : "#242f40";

  const scanner = (
    <section className="panel scanner" aria-busy={busy}>
      <div className="panel-heading">
        <div>
          <h2>New scan</h2>
        </div>
        <span className="scan-icon">
          <ScanLine size={25} />
        </span>
      </div>
      <div className="tabs">
        <button
          aria-pressed={kind === "url" && !qr}
          className={kind === "url" && !qr ? "active" : ""}
          onClick={() => switchKind("url")}
        >
          <Globe2 size={16} /> URL
        </button>
        <button
          aria-pressed={kind === "email"}
          className={kind === "email" ? "active" : ""}
          onClick={() => switchKind("email")}
        >
          <Mail size={16} /> Email
        </button>
        <button
          aria-pressed={kind === "sms"}
          className={kind === "sms" ? "active" : ""}
          onClick={() => switchKind("sms")}
        >
          <MessageSquare size={16} /> SMS
        </button>
        <button
          aria-pressed={qr}
          className={qr ? "active" : ""}
          onClick={() => switchKind("qr")}
        >
          <QrCode size={16} /> QR
        </button>
      </div>
      <form onSubmit={runScan}>
        {qr && <QR accept={setContent} />}
        <label htmlFor="scan-input">
          {kind === "url"
            ? "URL or domain"
            : kind === "sms"
              ? "SMS text"
              : "Suspicious email text"}
        </label>
        {kind === "url" ? (
          <div className="input-wrap">
            <Globe2 size={18} />
            <Input
              id="scan-input"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="https://example.com"
              maxLength={2048}
              required
            />
          </div>
        ) : (
          <textarea
            id="scan-input"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              kind === "sms" ? "Paste the message here" : "Paste the email here"
            }
            rows={5}
            maxLength={16000}
            required
          />
        )}
        {kind === "url" && (
          <details className="compare">
            <summary>Check for a fake website</summary>
            <label htmlFor="official">
              Expected official domain (optional)
            </label>
            <input
              id="official"
              className="field"
              value={expected}
              maxLength={253}
              onChange={(e) => expectDomain(e.target.value)}
              placeholder="example.com"
            />
            <p>
              Compare the link with a domain you trust. The URL scanner also
              checks for common brand lookalikes without visiting the page.
            </p>
          </details>
        )}

        <div className="provider-options">
          <div className="provider-options-head">
            <strong>Optional integrations</strong>
            <button
              type="button"
              className="text-button"
              onClick={() => setInfo(true)}
            >
              Settings <ArrowUpRight size={12} />
            </button>
          </div>
          {kind === "url" && (
            <label
              className={`provider-option ${!config.virustotal.configured ? "unavailable" : ""}`}
            >
              <input
                type="checkbox"
                checked={useVT}
                disabled={!config.virustotal.configured}
                onChange={(e) => setUseVT(e.target.checked)}
              />
              <span>
                <strong>
                  <Globe2 size={14} /> VirusTotal reputation lookup
                </strong>
                <small>
                  Send the URL origin only, never its path or query.
                </small>
              </span>
              <ProviderState configured={config.virustotal.configured} />
            </label>
          )}
          <label
            className={`provider-option ${!config.gemini.configured ? "unavailable" : ""}`}
          >
            <input
              type="checkbox"
              checked={useGemini}
              disabled={!config.gemini.configured}
              onChange={(e) => setUseGemini(e.target.checked)}
            />
            <span>
              <strong>
                <Sparkles size={14} /> Gemini explanation
              </strong>
              <small>
                Send sanitized finding types and scores, not your input.
              </small>
            </span>
            <ProviderState configured={config.gemini.configured} />
          </label>
        </div>
        {busy && (
          <div className="stages" role="status">
            {stage}
            <progress />
          </div>
        )}
        <div className="scanner-footer">
          <span>
            <LockKeyhole size={13} /> No suspicious links opened
          </span>
          <button
            className="primary"
            disabled={busy || !content.trim()}
            type="submit"
          >
            {busy ? "Analyzing…" : "Run scan"}
            <ArrowRight size={16} />
          </button>
        </div>
      </form>
      <button
        className="text-button example"
        onClick={() => {
          setContent(
            kind === "url"
              ? "http://security-account-verify.example.com/login"
              : kind === "sms"
                ? "Urgent parcel delivery. Pay now at https://example.org"
                : "URGENT: Your account will be suspended. Verify your password immediately at https://signin.example.com",
          );
        }}
      >
        Try an example <ArrowUpRight size={13} />
      </button>
    </section>
  );

  const table = (items, full = false) => (
    <section className="panel table-panel">
      <div className="panel-heading">
        <div>
          <h2>{full ? "All scans" : "Recent activity"}</h2>
          <p>
            {full
              ? "Search and review saved threat reports."
              : "Your latest analysis results."}
          </p>
        </div>
        {!full ? (
          <button className="secondary" onClick={() => navigate("history")}>
            View history <ArrowRight size={15} />
          </button>
        ) : (
          <button
            className="secondary"
            disabled={!items.length}
            onClick={() => download(items)}
          >
            <ArrowDownToLine size={15} /> Export JSON
          </button>
        )}
      </div>
      {full && (
        <div className="table-controls">
          <div className="input-wrap search">
            <Search size={16} />
            <input
              aria-label="Search scans"
              placeholder="Search scans"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter severity"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All severities</option>
            <option value="priority">High + critical</option>
            {levels.map((l) => (
              <option key={l} value={l}>
                {l[0].toUpperCase() + l.slice(1)}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Target</th>
              <th>Risk level</th>
              <th>Score</th>
              <th>Scanned at</th>
              <th>
                <span className="sr-only">Details</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              <tr key={s.id}>
                <td>
                  <button
                    className="target-button"
                    onClick={() => setSelected(s)}
                  >
                    <span className="target-icon">
                      {s.kind === "url" ? (
                        <Globe2 size={16} />
                      ) : (
                        <Mail size={16} />
                      )}
                    </span>
                    <span className="target-text">
                      <strong>{s.target}</strong>
                      <small>
                        {s.kind === "url"
                          ? "URL analysis"
                          : s.kind === "sms"
                            ? "SMS analysis"
                            : "Email analysis"}
                        {s.demo ? " · Demo" : ""}
                      </small>
                    </span>
                  </button>
                </td>
                <td>
                  <Risk value={s.risk} />
                </td>
                <td>
                  <div className="score-cell">
                    <span>
                      {s.score}
                      <small>/100</small>
                    </span>
                    <span className="mini-track">
                      <i
                        style={{
                          width: `${s.score}%`,
                          background: colors[s.risk],
                        }}
                      />
                    </span>
                  </div>
                </td>
                <td className="date">{formatDate(s.created_at)}</td>
                <td>
                  <button
                    className="icon-button"
                    onClick={() => setSelected(s)}
                    aria-label="View report"
                  >
                    <ChevronRight size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <div className="empty">
            <FileSearch size={29} />
            <strong>
              {loading
                ? "Loading reports…"
                : full && scans.length
                  ? "No matching scans"
                  : "No scans yet"}
            </strong>
            <span>
              {full && scans.length
                ? "Try a different search or severity."
                : "Run a scan or load synthetic demo reports to explore the dashboard."}
            </span>
            {!scans.length && !loading && (
              <button
                className="secondary"
                disabled={demoBusy}
                onClick={loadDemo}
              >
                {demoBusy ? "Loading…" : "Load demo reports"}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );

  return (
    <div
      className={"app " + theme + (collapsed ? " compact" : "")}
      onPointerMove={(e) => {
        const b = e.target.closest("button.primary");
        if (!b || e.pointerType === "touch") return;
        const r = b.getBoundingClientRect();
        b.style.translate =
          ((e.clientX - r.left) / r.width - 0.5) * 7 +
          "px " +
          ((e.clientY - r.top) / r.height - 0.5) * 6 +
          "px";
      }}
      onPointerOut={(e) => {
        const b = e.target.closest("button.primary");
        if (
          b &&
          (!(e.relatedTarget instanceof Node) || !b.contains(e.relatedTarget))
        )
          b.style.translate = "";
      }}
    >
      <Background />
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <Brand />
        <div className="workspace">
          <div className="workspace-avatar">
            <Shield size={17} />
          </div>
          <div>
            <strong>
              {session ? "Private workspace" : "Personal workspace"}
            </strong>
            <small title={session?.user?.email}>
              {session?.user?.email || "Local security lab"}
            </small>
          </div>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav.map(([key, Icon, label]) => (
            <button
              key={key}
              onClick={() => navigate(key)}
              className={page === key ? "nav-active" : ""}
            >
              <Icon size={19} />
              <span>{label}</span>
              {page === key && (
                <motion.span layoutId="nav-marker" className="nav-indicator" />
              )}
            </button>
          ))}
        </nav>
        <div className="nav-label engine-label">SYSTEM</div>
        <button className="nav-link" onClick={() => setInfo(true)}>
          <Info size={19} />
          <span>Integrations &amp; engine</span>
        </button>
        <div className="sidebar-bottom">
          <div className="local-card">
            <div>
              <span className={`status-dot ${connected ? "online" : ""}`} />
              <strong>{connected ? "Engine online" : "Engine offline"}</strong>
            </div>
            <p>Local scoring · optional enrichment</p>
            <button className="text-button" onClick={() => setInfo(true)}>
              About the engine <ExternalLink size={12} />
            </button>
          </div>
          <div className="sidebar-footer">
            <ShieldCheck size={15} /> CyberShield AI <span>v0.2</span>
          </div>
        </div>
      </aside>
      {mobileOpen && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        />
      )}
      <main>
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-button fold"
              aria-label="Toggle sidebar"
              onClick={() => collapse(!collapsed)}
            >
              <PanelLeft size={19} />
            </button>
            <Wordmark />
            <button
              className="icon-button menu-toggle"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={21} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{title}</strong>
          </div>
          <div className="top-actions">
            <button
              className="secondary quick"
              onClick={() => openPalette(true)}
              aria-label="Quick actions"
            >
              <Command size={15} />
              <span>Ctrl K</span>
            </button>
            <button
              className="icon-button"
              aria-label="Toggle theme"
              onClick={themeChange}
            >
              {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <div className="live-pill">
              <span className={`status-dot ${connected ? "online" : ""}`} />
              {connected ? "API connected" : "API unavailable"}
            </div>
            {signOut ? (
              <button
                className="secondary signout"
                onClick={async () => {
                  try {
                    await signOut();
                  } catch (e) {
                    setError(e.message);
                  }
                }}
                title="Sign out"
              >
                <LogOut size={15} />
                <span>Sign out</span>
              </button>
            ) : (
              <button
                className="avatar"
                onClick={() => setInfo(true)}
                title="Local workspace"
              >
                <ShieldCheck size={18} />
              </button>
            )}
          </div>
        </header>
        <motion.div
          key={page}
          className="content"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
        >
          <div
            className={
              page === "dashboard"
                ? "page-heading overview-hero"
                : "page-heading"
            }
          >
            {page === "dashboard" && (
              <>
                <Spotlight />
                <ShieldScene busy={busy} />
              </>
            )}
            <div>
              <div className="page-kicker">
                <Activity size={15} /> SECURITY OPERATIONS
              </div>
              <PageTitle title={title} />
              <p>
                {page === "dashboard"
                  ? "Check a link, email, SMS or QR code for signs of phishing."
                  : page === "history"
                    ? "Your locally stored scan results and risk assessments."
                    : page === "url"
                      ? "Identify potentially suspicious patterns in a URL without visiting it."
                      : ["sms", "email"].includes(page)
                        ? "Identify common social-engineering signals in messages."
                        : page === "qr"
                          ? "Extract a link without opening it."
                          : ""}
              </p>
            </div>
            {page === "dashboard" && (
              <button
                className="secondary sample-button"
                disabled={demoBusy || demoCount > 0}
                onClick={loadDemo}
              >
                <FileSearch size={17} />
                {demoBusy
                  ? "Loading…"
                  : demoCount
                    ? "Demo loaded"
                    : "Load demo"}
              </button>
            )}
          </div>
          {error && (
            <div className="error" role="alert">
              <CircleAlert size={17} />
              {error}
              <button
                className="icon-button"
                aria-label="Dismiss error"
                onClick={() => setError("")}
              >
                <X size={17} />
              </button>
            </div>
          )}
          {demoCount > 0 && (
            <div className="demo-notice">
              <Info size={15} /> Includes {demoCount} synthetic demo{" "}
              {demoCount === 1 ? "report" : "reports"}. Demo results are labeled
              and do not represent real threat intelligence.
            </div>
          )}
          {page === "dashboard" ? (
            <>
              {controls}
              {show("stats") && (
                <div className="stats-grid">
                  {stats.map(
                    ({ label, value, icon: Icon, tone, sub }, index) => (
                      <DepthCard key={label}>
                        <button
                          className="card-hit"
                          aria-label={"View " + label}
                          onClick={() => {
                            navigate("history");
                            setFilter(
                              ["all", "priority", "medium", "low"][index],
                            );
                          }}
                        />
                        <div className="stat-top">
                          <span>{label}</span>
                          <span className={`stat-icon ${tone}`}>
                            <Icon size={19} />
                          </span>
                        </div>
                        <strong className="stat-value">
                          {loading ? "—" : <Counter value={value} />}
                        </strong>
                        <small>{sub}</small>
                      </DepthCard>
                    ),
                  )}
                </div>
              )}
              <div
                className={
                  show("risk") ? "dashboard-grid" : "dashboard-grid solo"
                }
              >
                {scanner}
                {show("risk") && (
                  <section className="panel distribution">
                    <div className="panel-heading">
                      <div>
                        <h2>Risk distribution</h2>
                        <p>Severity across saved reports</p>
                      </div>
                      <span className="stat-icon blue">
                        <Activity size={18} />
                      </span>
                    </div>
                    <div className="distribution-body">
                      <div
                        className={scans.length ? "donut" : "donut awaiting"}
                        style={{ background: chart }}
                      >
                        <div>
                          <span>{scans.length}</span>
                          <small>Total scans</small>
                        </div>
                      </div>
                      <div className="legend">
                        {levels.map((level) => (
                          <div key={level}>
                            <span
                              className="legend-dot"
                              style={{ background: colors[level] }}
                            />
                            <span className="legend-name">{level}</span>
                            <strong>{counts[level]}</strong>
                            <small>
                              {scans.length
                                ? Math.round(
                                    (counts[level] / scans.length) * 100,
                                  )
                                : 0}
                              %
                            </small>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="distribution-note">
                      <ShieldCheck size={15} /> Heuristics-based scoring, not a
                      confirmed verdict.
                    </div>
                  </section>
                )}
              </div>
              {(show("trend") || show("map")) && (
                <div
                  className={
                    show("trend") && show("map") ? "insights" : "insights solo"
                  }
                >
                  {show("trend") && <Trend scans={scans} />}
                  {show("map") && (
                    <Suspense fallback={<p>Preparing globe...</p>}>
                      <GlobeView api={api} />
                    </Suspense>
                  )}
                </div>
              )}
              {show("history") && table(scans.slice(0, 5))}
            </>
          ) : page === "profile" ? (
            <Profile scans={scans} session={session} navigate={navigate} />
          ) : page === "breaches" ? (
            <Breaches api={api} session={session} />
          ) : page === "globe" ? (
            <Suspense fallback={<p>Preparing globe…</p>}>
              <GlobeView api={api} />
            </Suspense>
          ) : page === "hash" ? (
            <HashTool api={api} />
          ) : page === "password" ? (
            <Strength />
          ) : page === "learn" ? (
            <Learn user={session?.user?.id || "local"} />
          ) : page === "history" ? (
            table(filtered, true)
          ) : (
            <div className="scanner-page">
              {scanner}
              <section className="panel guide">
                <span className="stat-icon green">
                  <ShieldCheck size={21} />
                </span>
                <h2>What gets checked?</h2>
                <p>
                  {kind === "url"
                    ? "URL structure, protocol, IP-based destinations, suspicious wording, shortened links and executable-looking paths."
                    : "Urgency, credential requests, threats of account loss, payment requests, links, downloads and reward lures."}
                </p>
                <hr />
                <h3>Privacy by design</h3>
                <p>
                  {kind === "url"
                    ? "Full URLs are analyzed locally; only the origin and findings are saved. No destination is contacted."
                    : "Message content is analyzed locally and not retained. Only findings and score are saved."}
                </p>
                <hr />
                <h3>Know the limits</h3>
                <p>
                  This is an explainable triage tool, not a verdict. An optional
                  VirusTotal origin report is separate evidence; sender
                  authentication and malware are not verified.
                </p>
              </section>
            </div>
          )}
          <footer>
            <span>
              <LockKeyhole size={13} /> Local-first analysis
            </span>
            <span>CyberShield AI · Security workspace</span>
          </footer>
        </motion.div>
      </main>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {palette && (
        <Palette
          close={() => openPalette(false)}
          options={[
            ...nav.map(([k, I, name]) => [name, () => navigate(k)]),
            ["Switch theme", themeChange],
            ["Security assistant", () => openChat({})],
            ["Integration settings", () => setInfo(true)],
          ]}
        />
      )}
      {chat ? (
        <Chat report={chat.report} api={api} close={() => openChat(null)} />
      ) : (
        <button
          className="assistant-launch"
          aria-label="Open security assistant"
          onClick={() => openChat({})}
        >
          <MessagesSquare size={24} />
        </button>
      )}
      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <section
            className="report-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Scan report"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">
                  ANALYSIS REPORT {selected.demo ? "· DEMO" : ""}
                </div>
                <h2>
                  {selected.kind === "url"
                    ? "URL analysis"
                    : selected.kind === "sms"
                      ? "SMS analysis"
                      : "Email analysis"}
                </h2>
                <p>{selected.target}</p>
              </div>
              <button
                autoFocus
                className="icon-button"
                onClick={() => setSelected(null)}
                aria-label="Close report"
              >
                <X size={22} />
              </button>
            </div>
            <div className="report-summary">
              <div
                className="report-score"
                style={{
                  "--score": selected.score + "%",
                  "--severity": colors[selected.risk],
                }}
              >
                <strong>
                  <Counter value={selected.score} />
                </strong>
                <small>/100</small>
              </div>
              <div>
                <Risk value={selected.risk} />
                <h3>
                  {selected.signals.length}{" "}
                  {selected.signals.length === 1 ? "signal" : "signals"}{" "}
                  detected
                </h3>
                <p>{selected.method}</p>
                {selected.model && (
                  <p>
                    <b>URL classifier</b> {selected.model.verdict} ·{" "}
                    {selected.model.note}
                  </p>
                )}
              </div>
            </div>
            <h3 className="report-label">Detected signals</h3>
            {selected.signals.length ? (
              selected.signals.map((s, i) => (
                <div className="signal" key={i}>
                  <CircleAlert size={18} />
                  <div>
                    <strong>{s.title}</strong>
                    <p>{s.detail}</p>
                  </div>
                  <span>+{s.points}</span>
                </div>
              ))
            ) : (
              <div className="signal">
                <CheckCircle2 size={18} />
                <div>
                  <strong>No configured signals matched</strong>
                  <p>This does not guarantee the target is safe.</p>
                </div>
              </div>
            )}
            <ProviderFindings report={selected} />
            <h3 className="report-label">Recommended next steps</h3>
            <ul className="recommendations">
              {selected.recommendations.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <div className="modal-actions">
              <button
                className="secondary danger"
                onClick={() => remove(selected)}
              >
                <Trash2 size={15} /> Delete
              </button>
              <button
                className="secondary"
                onClick={() => {
                  openChat({ report: selected });
                  setSelected(null);
                }}
              >
                Ask Gemini
              </button>
              <button
                className="secondary"
                onClick={() =>
                  pdf(selected)
                    .then(() => notify("PDF prepared"))
                    .catch(() => notify("PDF export unavailable"))
                }
              >
                PDF
              </button>
              <button className="primary" onClick={() => download(selected)}>
                <ArrowDownToLine size={16} /> JSON
              </button>
            </div>
          </section>
        </div>
      )}
      {info && (
        <div className="modal-backdrop" onClick={() => setInfo(false)}>
          <section
            className="report-modal info-modal"
            role="dialog"
            aria-modal="true"
            aria-label="About analysis engine"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">SYSTEM INFORMATION</div>
                <h2>Integrations &amp; analysis engine</h2>
              </div>
              <button
                autoFocus
                className="icon-button"
                onClick={() => setInfo(false)}
                aria-label="Close"
              >
                <X size={22} />
              </button>
            </div>
            <p>
              Local risk scoring always runs. External providers are optional
              and must be selected for each scan. Configuration is loaded from
              the server, not from keys stored in the browser.
            </p>
            <div className="info-list">
              <div>
                <span>API status</span>
                <strong>{connected ? "Connected" : "Offline"}</strong>
              </div>
              <div>
                <span>Storage</span>
                <strong>
                  {session ? "Account-scoped SQLite" : "Local SQLite"}
                </strong>
              </div>
              <div>
                <span>Gemini API</span>
                <ProviderState configured={config.gemini.configured} />
              </div>
              <div>
                <span>VirusTotal API</span>
                <ProviderState configured={config.virustotal.configured} />
              </div>
              <div>
                <span>Supabase Auth</span>
                <ProviderState configured={config.supabase.configured} />
              </div>
            </div>
            <div className="setup-box">
              <KeyRound size={17} />
              <div>
                <strong>Configure your provider keys</strong>
                <p>
                  Copy <code>cyber-shield/.env.example</code> to{" "}
                  <code>cyber-shield/.env</code>, fill in your own credentials,
                  restart the backend, then reload this page.
                </p>
                <div className="provider-links">
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Gemini <ArrowUpRight size={12} />
                  </a>
                  <a
                    href="https://www.virustotal.com/gui/my-apikey"
                    target="_blank"
                    rel="noreferrer"
                  >
                    VirusTotal <ArrowUpRight size={12} />
                  </a>
                  <a
                    href="https://supabase.com/dashboard"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Supabase <ArrowUpRight size={12} />
                  </a>
                </div>
              </div>
            </div>
            <button
              className="primary"
              onClick={() => window.location.reload()}
            >
              Reload configuration <Activity size={16} />
            </button>
          </section>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <MotionConfig reducedMotion="user">
    {previewOnly ? <Suspense fallback={<p>Loading CyberShield...</p>}><PagesPreview /></Suspense> : <AuthGate request={fetchApi}>
      {(props) => <App key={props.session?.user?.id || "local"} {...props} />}
    </AuthGate>}
  </MotionConfig>,
);
