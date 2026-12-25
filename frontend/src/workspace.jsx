import React, { useState, useRef, useEffect } from "react";
import { useReducedMotion } from "motion/react";
import {
  X,
  Sparkles,
  Send,
  CheckCircle2,
  ArrowRight,
  FileSearch,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

import { NumberTicker } from "./ui/NumberTicker";
export function Counter({ value }) {
  return useReducedMotion() ? (
    value.toLocaleString()
  ) : (
    <NumberTicker value={value} className="metric-ticker" />
  );
}

export function Trend({ scans }) {
  const [weekly, set] = useState(false),
    [hover, choose] = useState(null);
  const days = weekly ? 7 : 1,
    data = Array.from({ length: 7 }, (_, i) => {
      const end = new Date();
      end.setHours(24, 0, 0, 0);
      end.setDate(end.getDate() - (6 - i) * days);
      const start = new Date(end);
      start.setDate(start.getDate() - days);
      const rows = scans.filter(
        (s) => new Date(s.created_at) >= start && new Date(s.created_at) < end,
      );
      return {
        label: start.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
        count: rows.length,
        high: rows.filter((s) => ["critical", "high"].includes(s.risk)).length,
      };
    });
  const max = Math.max(1, ...data.map((d) => d.count)),
    current = data[hover ?? 6];
  return (
    <section className="panel extra trend">
      <div className="spread">
        <h2>Scan activity</h2>
        <select
          aria-label="Time interval"
          value={weekly ? "week" : "day"}
          onChange={(e) => set(e.target.value === "week")}
        >
          <option value="day">Daily</option>
          <option value="week">Weekly</option>
        </select>
      </div>
      <p aria-live="polite">
        {weekly ? "7 days from " : ""}
        {current.label} · {current.count} scans · {current.high} high or
        critical
      </p>
      <div className="bars">
        {data.map((d, i) => (
          <button
            key={i}
            onFocus={() => choose(i)}
            onMouseEnter={() => choose(i)}
            onClick={() => choose(i)}
            aria-label={d.label + " " + d.count + " scans"}
            aria-pressed={(hover ?? 6) === i}
          >
            <div>
              <i style={{ height: (100 * d.count) / max + "%" }}>
                <b style={{ height: (100 * d.high) / (d.count || 1) + "%" }} />
              </i>
            </div>
            <span>{d.label}</span>
          </button>
        ))}
      </div>
      <div className="keyline">
        <span>● All scans</span>
        <span>● High or critical</span>
      </div>
    </section>
  );
}

export function QR({ accept }) {
  const [hint, set] = useState("");
  async function decode(e) {
    const f = e.target.files[0];
    if (!f) return;
    e.target.value = "";
    if (f.size > 10000000) return set("Choose an image under 10 MB.");
    let img;
    try {
      set("Reading image…");
      const { default: read } = await import("jsqr");
      img = await createImageBitmap(f);
      const c = document.createElement("canvas"),
        k = Math.min(1, 2000 / Math.max(img.width, img.height));
      c.width = img.width * k;
      c.height = img.height * k;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const result = read(
        ctx.getImageData(0, 0, c.width, c.height).data,
        c.width,
        c.height,
      );
      if (!result) return set("No QR code found. Try a sharper image.");
      if (!/^https?:\/\//i.test(result.data.trim()))
        return set("This code does not contain an HTTP or HTTPS link.");
      accept(result.data.trim());
      set("Link extracted. Review it before running a scan.");
    } catch {
      set("Could not read this image. Try PNG or JPEG.");
    } finally {
      img?.close();
    }
  }
  return (
    <div className="upload">
      <label>
        QR image · processed on this device
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={decode}
        />
      </label>
      <small role="status">{hint}</small>
    </div>
  );
}

export function HashTool({ api }) {
  const [digest, set] = useState(""),
    [feedback, tell] = useState(""),
    [result, show] = useState(),
    [busy, wait] = useState(false);
  async function hash(e) {
    const f = e.target.files[0];
    if (!f) return;
    e.target.value = "";
    set("");
    show(null);
    if (f.size > 64 * 1024 * 1024)
      return tell("For files over 64 MB, paste the SHA-256 hash below.");
    try {
      wait(true);
      tell("Calculating SHA-256…");
      const bytes = new Uint8Array(
        await crypto.subtle.digest("SHA-256", await f.arrayBuffer()),
      );
      set(Array.from(bytes, (v) => v.toString(16).padStart(2, "0")).join(""));
      tell("Hash calculated locally. The file stays on this device.");
    } catch {
      tell("Could not calculate the hash.");
    } finally {
      wait(false);
    }
  }
  async function lookup() {
    wait(true);
    tell("Looking up the hash…");
    show(null);
    try {
      const r = await api("/file-report", {
        method: "POST",
        body: JSON.stringify({ digest }),
      });
      show(r);
      tell(r.message);
    } catch (e) {
      tell(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel extra">
      <h2>File reputation</h2>
      <p>
        Choose a file or paste its SHA-256 hash. Only the hash is shared with
        VirusTotal when you request a report.
      </p>
      <input
        type="file"
        aria-label="Choose file to hash"
        disabled={busy}
        onChange={hash}
      />
      <label>
        SHA-256
        <input
          className="field"
          value={digest}
          disabled={busy}
          placeholder="64 hexadecimal characters"
          onChange={(e) => {
            set(e.target.value.trim());
            show(null);
            tell("");
          }}
        />
      </label>
      <button
        className="primary"
        disabled={busy || !/^[a-f0-9]{64}$/i.test(digest)}
        onClick={lookup}
      >
        <FileSearch size={17} />
        Look up on VirusTotal
      </button>
      <p role="status">{feedback}</p>
      {result?.counts && (
        <>
          <div className="vt-counts">
            {Object.entries(result.counts).map(([key, num]) => (
              <div key={key} className={"vt-" + key}>
                <strong>{num}</strong>
                <span>{key}</span>
              </div>
            ))}
          </div>
          {result.last_analysis_date && (
            <p>
              Last analysis{" "}
              {new Date(result.last_analysis_date * 1000).toLocaleString()}
            </p>
          )}
        </>
      )}
    </section>
  );
}

export function Strength() {
  const [result, set] = useState(null),
    ref = useRef(null);
  async function estimate() {
    const { default: estimate } = await import("zxcvbn");
    if (!ref.current) return;
    const value = ref.current.value;
    if (!value) return set(null);
    const { score, feedback } = estimate(value.slice(0, 128));
    set({ score, feedback });
  }
  return (
    <section className="panel extra">
      <h2>Password strength</h2>
      <p>
        Try a sample passphrase. This estimate runs in your browser and is never
        saved or sent.
      </p>
      <label>
        Sample passphrase
        <input
          type="password"
          ref={ref}
          autoComplete="new-password"
          className="field"
          maxLength={128}
          onChange={estimate}
        />
      </label>
      <progress max="5" value={result ? result.score + 1 : 0} />
      <h3 aria-live="polite">
        {result
          ? ["Very weak", "Weak", "Fair", "Strong", "Very strong"][result.score]
          : "Waiting for a sample"}
      </h3>
      <p>
        {result?.feedback.warning} {result?.feedback.suggestions.join(" ")}
      </p>
      <button
        className="secondary"
        onClick={() => {
          ref.current.value = "";
          set(null);
        }}
      >
        Clear sample
      </button>
    </section>
  );
}

const quiz = [
  [
    "A courier text asks for a small payment through a link. What should you do?",
    [
      "Use the link",
      "Check the official courier app",
      "Reply with your address",
    ],
    1,
    "Verify the shipment through a channel you already trust.",
  ],
  [
    "A caller claiming to be support asks for your one-time code.",
    [
      "Share it once",
      "Send a screenshot",
      "Hang up and call the official support line",
    ],
    2,
    "One-time codes can authorize access to your account.",
  ],
  [
    "A scan shows zero detections. What does that tell you?",
    [
      "No matching signals were found",
      "The site is guaranteed safe",
      "The sender is verified",
    ],
    0,
    "Scanners can miss new or unfamiliar threats.",
  ],
  [
    "Which habit limits damage if one account leaks?",
    [
      "Reuse a long password",
      "Use a unique password for each account",
      "Change only the last digit",
    ],
    1,
    "A password manager can help you keep separate credentials.",
  ],
  [
    "How should you check a QR code on a public poster?",
    [
      "Review the destination before opening",
      "Open it automatically",
      "Trust the logo",
    ],
    0,
    "A sticker can replace the original destination.",
  ],
];
export function Learn({ user }) {
  const key = "cyber-practice-" + user;
  const [answers, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
      return [];
    }
  });
  const [i, next] = useState(Math.min(answers.length, quiz.length));
  const score = answers.filter((a, j) => quiz[j]?.[2] === a).length * 20;
  function save(a) {
    set(a);
    localStorage.setItem(key, JSON.stringify(a));
  }
  const q = quiz[i];
  return (
    <section className="panel extra">
      <div className="spread">
        <h2>Security awareness</h2>
        <strong>Personal score · {score}/100</strong>
      </div>
      <p>
        Each correct answer earns 20 points. This measures quiz performance
        only. Progress stays in this browser.
      </p>
      <progress value={score} max="100" />
      {q ? (
        <>
          <h3>
            {i + 1} / 5 · {q[0]}
          </h3>
          {q[1].map((text, j) => (
            <button
              key={j}
              className={
                "answer " +
                (answers[i] != null
                  ? j === q[2]
                    ? "correct"
                    : j === answers[i]
                      ? "wrong"
                      : ""
                  : "")
              }
              disabled={answers[i] != null}
              onClick={() => save([...answers, j])}
            >
              {text}
            </button>
          ))}
          {answers[i] != null && (
            <>
              <p>
                {answers[i] === q[2] ? "Correct. " : "Try this instead. "}
                {q[3]}
              </p>
              <button className="primary" onClick={() => next(i + 1)}>
                Continue <ArrowRight size={15} />
              </button>
            </>
          )}
        </>
      ) : (
        <>
          <h3>{score / 20} of 5 correct</h3>
          <button
            className="secondary"
            onClick={() => {
              next(0);
              save([]);
            }}
          >
            Retake quiz
          </button>
        </>
      )}
    </section>
  );
}

function Typed({ text }) {
  const reduced = useReducedMotion(),
    [n, set] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const t = setInterval(
      () =>
        set((i) => {
          if (i >= text.length) clearInterval(t);
          return i + 5;
        }),
      20,
    );
    return () => clearInterval(t);
  }, [text, reduced]);
  return reduced ? text : text.slice(0, n);
}
export function Chat({ api, report, close }) {
  const [messages, set] = useState([]),
    [question, edit] = useState(""),
    [busy, wait] = useState(false),
    log = useRef();
  useEffect(() => {
    const ob = new MutationObserver(() => {
      log.current?.scrollTo(0, log.current.scrollHeight);
    });
    ob.observe(log.current, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    return () => ob.disconnect();
  }, []);
  async function send(e) {
    e.preventDefault();
    if (!question.trim() || busy) return;
    const q = question.trim();
    wait(true);
    edit("");
    set([...messages, { q }]);
    try {
      const result = await api("/assistant", {
        method: "POST",
        body: JSON.stringify({
          question: q,
          report_id: report?.id,
          previous: messages
            .slice(-2)
            .map((m) => m.q + " " + m.a)
            .join(" ")
            .slice(-2400),
        }),
      });
      set([...messages, { q, a: result.text || result.message }]);
    } catch (e) {
      set([...messages, { q, a: e.message }]);
    } finally {
      wait(false);
    }
  }
  return (
    <section
      className="chat panel extra"
      role="dialog"
      aria-label="Gemini security assistant"
    >
      <div className="spread">
        <h2>
          <Sparkles size={18} /> Security assistant
        </h2>
        <button
          className="icon-button"
          aria-label="Close assistant"
          onClick={close}
        >
          <X />
        </button>
      </div>
      <p>
        Gemini receives your messages and recent chat context
        {report ? " plus findings from this " + report.kind + " report" : ""}.
        Leave out private data. Verify AI advice independently.
      </p>
      <div className="chatlog" ref={log}>
        {!messages.length &&
          [
            "How do I verify a suspicious link?",
            report
              ? "Explain this report and my next steps."
              : "What makes an email suspicious?",
          ].map((q) => (
            <button className="answer" key={q} onClick={() => edit(q)}>
              {q}
            </button>
          ))}
        {messages.map(({ q, a }, i) => (
          <div key={i}>
            <div className="bubble">{q}</div>
            <div className="reply">{a ? <Typed text={a} /> : "Thinking…"}</div>
          </div>
        ))}
      </div>
      <form onSubmit={send}>
        <input
          autoFocus
          className="field"
          aria-label="Ask Gemini"
          maxLength={1200}
          placeholder="Ask about online safety"
          value={question}
          onChange={(e) => edit(e.target.value)}
        />
        <button
          className="primary"
          aria-label="Send to Gemini"
          disabled={busy || !question.trim()}
        >
          <Send size={17} />
        </button>
      </form>
    </section>
  );
}
