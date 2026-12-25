import React, { useEffect, useRef, useState } from "react";
import {
  geoOrthographic,
  geoPath,
  geoGraticule10,
  geoDistance,
  geoInterpolate,
  geoCentroid,
} from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import { Pause, Play, Minus, Plus } from "lucide-react";
import { useReducedMotion } from "motion/react";

const land = feature(world, world.objects.countries);
const demoSites = [
  ["India", [78, 22], 48, 12],
  ["Japan", [138, 36], 27, 5],
  ["Singapore", [104, 1], 34, 9],
  ["Australia", [135, -26], 18, 2],
  ["Germany", [10, 51], 31, 8],
  ["Kenya", [37, 0], 14, 3],
  ["Brazil", [-52, -12], 22, 6],
  ["United States", [-99, 38], 52, 11],
  ["Canada", [-105, 55], 15, 4],
  ["United Kingdom", [-2, 54], 39, 10],
];
const grid = geoGraticule10();
function mapSites(data) {
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  return Object.entries(data.items)
    .flatMap(([code, count]) => {
      const name = names.of(code),
        feature = land.features.find((f) => f.properties.name === name);
      const pos =
        demoSites.find((d) => d[0] === name)?.[1] ||
        (feature && geoCentroid(feature));
      return pos && pos.every(Number.isFinite)
        ? [[name, pos, count, data.total]]
        : [];
    })
    .sort((a, b) => b[2] - a[2]);
}
export default function Globe({ api }) {
  const [data, set] = useState(null),
    [message, tell] = useState("Connecting to the public feed..."),
    [demo, toggle] = useState(false),
    [attempt, retry] = useState(0);
  const latest = useRef(api);
  latest.current = api;
  useEffect(() => {
    let active = true;
    async function sync() {
      try {
        const result = await latest.current("/threats");
        if (!active) return;
        const sites = mapSites(result);
        if (!sites.length) throw Error();
        set({ ...result, sites });
        tell("");
      } catch {
        if (active) tell("Feed unavailable. Check the API connection.");
      }
    }
    sync();
    const id = setInterval(sync, 900000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [attempt]);
  if (!demo && !data)
    return (
      <section className="panel extra">
        <h2>Ransomware reports</h2>
        <p role="status">{message}</p>
        <button
          className="secondary"
          onClick={() => {
            tell("Connecting...");
            retry(attempt + 1);
          }}
        >
          Retry
        </button>{" "}
        <button className="secondary" onClick={() => toggle(true)}>
          Explore simulated globe
        </button>
      </section>
    );
  return (
    <World
      key={demo ? "demo" : data.asOf}
      sites={demo ? demoSites : data.sites}
      feed={demo ? null : data}
      message={message}
      toggle={() => toggle(!demo)}
    />
  );
}
export function DemoGlobe() {
 return <World sites={demoSites} />
}
function World({ sites, feed, message, toggle }) {
  const reduced = useReducedMotion(),
    ref = useRef(),
    pose = useRef({ lon: sites[0][1][0], lat: sites[0][1][1], zoom: 1 }),
    drag = useRef(null),
    points = useRef([]);
  const [active, setActive] = useState(0),
    [paused, pause] = useState(!!reduced),
    [hover, setHover] = useState(null);
  const focus = (i) => {
    setActive(i);
    pause(true);
    pose.current.lon = sites[i][1][0];
    pose.current.lat = sites[i][1][1];
    pose.current.zoom = 1;
  };
  useEffect(() => {
    const el = ref.current,
      c = el.getContext("2d"),
      view = geoOrthographic().precision(0.6),
      path = geoPath(view, c);
    let frame,
      last = 0,
      visible = false,
      elapsed = 0,
      prev = "";
    function draw(now) {
      if (!visible) return;
      frame = requestAnimationFrame(draw);
      if (now - last < 40) return;
      const { clientWidth: w, clientHeight: h } = el,
        p = pose.current,
        dt = Math.min(80, now - last);
      last = now;
      if (!paused && !reduced && !drag.current) {
        p.lon += dt * 0.004;
        elapsed += dt;
      }
      const key = [w, h, p.lon, p.lat, p.zoom].join();
      if (key === prev || !w || !h) return;
      prev = key;
      const d = Math.min(2, devicePixelRatio),
        r = Math.min(w * 0.46, h * 0.46) * p.zoom;
      if (el.width !== Math.round(w * d) || el.height !== Math.round(h * d)) {
        el.width = Math.round(w * d);
        el.height = Math.round(h * d);
        c.setTransform(d, 0, 0, d, 0, 0);
      }
      c.clearRect(0, 0, w, h);
      view
        .rotate([-p.lon, -p.lat])
        .translate([w / 2, h / 2])
        .scale(r);
      function paint(shape, fill, stroke, width) {
        c.beginPath();
        path(shape);
        if (fill) {
          c.fillStyle = fill;
          c.fill();
        }
        c.lineWidth = width;
        c.strokeStyle = stroke;
        c.stroke();
      }
      const g = c.createRadialGradient(
        w / 2 - r * 0.32,
        h / 2 - r * 0.4,
        0,
        w / 2,
        h / 2,
        r,
      );
      g.addColorStop(0, "#164763");
      g.addColorStop(0.9, "#081c34");
      g.addColorStop(1, "#105869");
      c.shadowBlur = 25;
      c.shadowColor = "#30dec98c";
      paint({ type: "Sphere" }, g, "#59d3cb", 1);
      c.shadowBlur = 0;
      paint(land, "#20716e", "#51b6a3", 0.5);
      paint(grid, null, "#96deec33", 0.5);
      const front = (a) => geoDistance([p.lon, p.lat], a) < Math.PI / 2;
      function dot(a, color, size) {
        let [x, y] = view(a);
        c.beginPath();
        c.arc(x, y, size, 0, Math.PI * 2);
        c.fillStyle = color;
        c.shadowColor = color;
        c.shadowBlur = 10;
        c.fill();
        c.shadowBlur = 0;
        return [x, y];
      }
      points.current = [];
      sites.forEach(([, a], i) => {
        const b = sites[active][1];
        if (!feed && i !== active) {
          paint(
            { type: "LineString", coordinates: [a, b] },
            null,
            "#8affdba6",
            1,
          );
          const pos = geoInterpolate(a, b)((elapsed / 4600 + i * 0.27) % 1);
          if (front(pos)) dot(pos, "#caffef", 2);
        }
        if (front(a))
          points.current.push([
            ...dot(
              a,
              i === active ? "#ffba79" : "#88ffe1",
              i === active ? 6 : 4,
            ),
            i,
          ]);
      });
    }
    const ob = new IntersectionObserver(([v]) => {
      visible = v.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) frame = requestAnimationFrame(draw);
    });
    ob.observe(el);
    return () => {
      ob.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [paused, active, reduced]);
  function hit(e) {
    const b = ref.current.getBoundingClientRect();
    return points.current.find(
      ([x, y]) =>
        Math.hypot(x - e.clientX + b.left, y - e.clientY + b.top) < 13,
    )?.[2];
  }
  function move(e) {
    if (!drag.current) {
      setHover(hit(e) ?? null);
      return;
    }
    let p = pose.current,
      d = drag.current;
    p.lon = d.lon - (e.clientX - d.x) * 0.45;
    p.lat = Math.max(-80, Math.min(80, d.lat + (e.clientY - d.y) * 0.45));
  }
  const [country, , events, flags] = sites[hover ?? active];
  return (
    <section className="panel atlas">
      <div className="atlas-map">
        <canvas
          aria-label="Activity globe. Drag to rotate or choose a country from the list."
          ref={ref}
          onPointerDown={(e) => {
            ref.current.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, ...pose.current };
            pause(true);
            setHover(null);
          }}
          onPointerMove={move}
          onPointerLeave={() => setHover(null)}
          onPointerCancel={() => (drag.current = null)}
          onPointerUp={(e) => {
            const i = hit(e);
            if (
              drag.current &&
              Math.hypot(
                e.clientX - drag.current.x,
                e.clientY - drag.current.y,
              ) < 6 &&
              i != null
            )
              focus(i);
            drag.current = null;
          }}
        />
        <div className="maptools">
          {[
            [-0.2, Minus, "Zoom out"],
            [0.2, Plus, "Zoom in"],
          ].map(([n, I, label]) => (
            <button
              className="secondary"
              key={label}
              aria-label={label}
              onClick={() =>
                (pose.current.zoom = Math.min(
                  2,
                  Math.max(0.65, pose.current.zoom + n),
                ))
              }
            >
              <I size={16} />
            </button>
          ))}
          {!reduced && (
            <button
              className="secondary"
              aria-label={paused ? "Resume rotation" : "Pause rotation"}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          )}
        </div>
      </div>
      <div className="atlas-detail">
        <span className="sim-label">
          {feed
            ? feed.stale || message
              ? "Cached reports"
              : "Ransomware reports"
            : "Simulated activity"}
        </span>
        <h2>{country}</h2>
        <p>
          {feed
            ? "Reported victim locations / " +
              new Date(feed.asOf).toLocaleString()
            : "Drag the globe to explore sample events."}
        </p>
        <select
          aria-label="Country"
          value={active}
          onChange={(e) => focus(Number(e.target.value))}
        >
          {sites.map(([name], i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
        </select>
        <div className="metrics">
          <div>
            <strong>{events}</strong>
            {feed ? "Country reports" : "Sample scans"}
          </div>
          <div>
            <strong>{flags}</strong>
            {feed ? "Feed total" : "Flagged"}
          </div>
        </div>
        <p>
          {feed ? (
            <>
              <a
                target="_blank"
                rel="noreferrer"
                href="https://www.ransomware.live/"
              >
                Ransomware.live
              </a>{" "}
              / Unverified claims. {sites.reduce((n, r) => n + r[2], 0)} of{" "}
              {feed.total} mapped. Reports without a mapped country stay in the total. Refreshes every 15 min.
            </>
          ) : (
            "Fictional data for demonstration only."
          )}
        </p>
        {toggle && <button className="secondary" onClick={toggle}>
          {feed ? "View demo" : "Return to feed"}
        </button>}
      </div>
    </section>
  );
}
