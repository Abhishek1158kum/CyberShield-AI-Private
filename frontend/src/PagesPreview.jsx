import React, { useState, lazy, Suspense } from "react";
import { Welcome } from "./plus";
import { Wordmark } from "./security";
import { Learn, QR } from "./workspace";
import { pdf } from "./report";
import "./pages.css";

const Globe = lazy(() =>
  import("./globe").then((m) => ({ default: m.DemoGlobe })),
);
function LinkCheck() {
  const [value, setValue] = useState(""),
    [result, setResult] = useState(null);
  function edit(next) {
    setValue(next);
    setResult(null);
  }
  function inspect(event) {
    event.preventDefault();
    try {
      const url = new URL(value.trim());
      if (!["http:", "https:"].includes(url.protocol)) throw Error();
      const signals = [];
      function warn(title, detail, points) {
        signals.push({ title, detail, points });
      }
      if (url.protocol === "http:")
        warn("Unencrypted HTTP", "Check the official HTTPS address.", 20);
      if (url.username || url.password)
        warn(
          "Embedded credentials",
          "The actual hostname appears after the @ symbol.",
          30,
        );
      if (url.hostname.includes("xn--"))
        warn(
          "Internationalized domain",
          "Check the spelling of this hostname.",
          20,
        );
      if (
        /\.(com|net|org)\./.test(url.hostname) &&
        !/[.](com|net|org)[.][a-z]{2}$/.test(url.hostname)
      )
        warn(
          "Domain inside another hostname",
          "Check the end of the hostname carefully.",
          30,
        );
      setResult({
        id: "preview-" + Date.now(),
        created_at: new Date().toISOString(),
        demo: true,
        kind: "url",
        target: url.origin,
        signals,
        score: signals.reduce((n, s) => n + s.points, 0),
        method:
          "Browser demo with four address checks. No reputation lookup or ML analysis.",
        recommendations: [
          "Verify the destination through a trusted source before using it.",
        ],
      });
    } catch {
      setResult({ error: "Enter a complete http:// or https:// address." });
    }
  }
  return (
    <section className="panel extra">
      <h2>Inspect a link</h2>
      <p>
        Use a sample address or decode a QR image. Your browser checks the text
        without opening the link.
      </p>
      <form onSubmit={inspect}>
        <label>
          URL
          <input
            className="field"
            type="text"
            placeholder="https://example.com"
            required
            maxLength={2048}
            value={value}
            onChange={(e) => edit(e.target.value)}
          />
        </label>
        <div className="preview-actions">
          <button className="primary">Inspect address</button>
          <button
            type="button"
            className="secondary"
            onClick={() => edit("http://example.com.signin.test/login")}
          >
            Try an example
          </button>
        </div>
      </form>
      <QR accept={edit} />
      <div role="status">{result?.error}</div>
      {result?.signals && (
        <article>
          <h3>{result.target}</h3>
          {result.signals.map((s) => (
            <p key={s.title}>
              <b>{s.title}</b> {s.detail}
            </p>
          ))}
          <p>
            {result.signals.length === 0 ? "No basic flags found. " : ""}These
            four checks cannot establish safety.
          </p>
          <button
            className="secondary"
            onClick={() =>
              pdf({
                ...result,
                risk:
                  result.score >= 80
                    ? "critical"
                    : result.score >= 60
                      ? "high"
                      : result.score >= 30
                        ? "medium"
                        : "low",
              })
            }
          >
            Download demo PDF
          </button>
        </article>
      )}
    </section>
  );
}
export default function PagesPreview() {
  const [open, setOpen] = useState(false);
  if (!open) return <Welcome preview start={() => setOpen(true)} />;
  return (
    <div className="pages-preview">
      <header>
        <Wordmark />
        <button className="secondary" onClick={() => setOpen(false)}>
          Back home
        </button>
      </header>
      <h1>Browser demo</h1>
      <p>
        Live API disconnected. Sign-in, saved scans and provider lookups require
        a hosted CyberShield backend.
      </p>
      <div className="preview-grid">
        <LinkCheck />
        <Learn user="pages-preview" />
      </div>
      <Suspense fallback={<p>Loading globe...</p>}>
        <Globe />
      </Suspense>
    </div>
  );
}
