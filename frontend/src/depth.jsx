import { Card } from "./ui/Card";
import React, { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

const tau = 2 * Math.PI;
const outline = [
  [0, -54],
  [19, -44],
  [46, -36],
  [45, -3],
  [41, 15],
  [32, 31],
  [17, 46],
  [0, 57],
  [-17, 46],
  [-32, 31],
  [-41, 15],
  [-45, -3],
  [-46, -36],
  [-19, -44],
];

export function ShieldScene({ busy }) {
  const ref = useRef(null),
    status = useRef(busy),
    reduced = useReducedMotion();
  const [fallback, fail] = React.useState(false);
  status.current = busy;
  useEffect(() => {
    if (reduced || fallback) return;
    let active = true,
      dispose;
    const lost = () => fail(true),
      el = ref.current;
    el.addEventListener("webglcontextlost", lost);
    import("./shield3d")
      .then(({ mount }) => {
        if (active) dispose = mount(el, status);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
      el.removeEventListener("webglcontextlost", lost);
      dispose?.();
    };
  }, [reduced, fallback]);
  return reduced || fallback ? (
    <CanvasShield busy={busy} />
  ) : (
    <canvas ref={ref} aria-hidden="true" className="shield-scene" />
  );
}
function CanvasShield({ busy }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const scanning = useRef(false);
  scanning.current = busy;
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext("2d");
    if (!ctx) return;
    const hero = canvas.parentElement;
    let frame,
      visible = true,
      last = -100,
      time = 0,
      px = 0,
      py = 0,
      x = 0,
      y = 0,
      w,
      h;
    const stars = Array.from({ length: 115 }, (_, i) => [
      Math.sin(i * 137.14),
      Math.cos(i * 37.78),
      i % 13,
    ]);
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render();
    };
    function render() {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.58, h * 0.51);
      const scale = Math.min(h / 151, w / 185);
      ctx.scale(scale, scale);
      const t = time,
        yaw = 0.18 + 0.47 * Math.sin(t * 0.94) + x * 0.44,
        pitch = 0.1 * Math.cos(0.85 * t) + y * 0.25;
      const bob = 3 * Math.sin(t * 1.37);
      function project(a, b, c) {
        const u = a * Math.cos(yaw) + c * Math.sin(yaw),
          z = c * Math.cos(yaw) - a * Math.sin(yaw);
        const k = 440 / (440 - z * Math.cos(pitch) - b * Math.sin(pitch));
        return [u * k, (b * Math.cos(pitch) - z * Math.sin(pitch)) * k + bob];
      }
      const path = (points, close = true) => {
        ctx.beginPath();
        points.forEach(([a, b], i) =>
          i ? ctx.lineTo(a, b) : ctx.moveTo(a, b),
        );
        if (close) ctx.closePath();
      };
      function glow(a, b, r, rgba) {
        const g = ctx.createRadialGradient(a, b, 0, a, b, r);
        g.addColorStop(0, rgba);
        g.addColorStop(1, "#00f4c000");
        ctx.fillStyle = g;
        ctx.fillRect(a - r, b - r, 2 * r, 2 * r);
      }
      glow(0, 0, 120, "#08e0bc48");
      for (const [a, b, c] of stars) {
        ctx.fillStyle =
          "rgba(123,255,230," + (0.32 + 0.23 * Math.sin(c + t * 1.6)) + ")";
        ctx.fillRect(
          ((a * w) / scale) * 0.6 + Math.cos(t + c) * 4,
          b * 78,
          (c + 4) / 10,
          (c + 4) / 10,
        );
      }
      const radius = Math.min(157, (w / scale) * 0.43);
      function orbit(front) {
        for (let j = 0; j < 3; j++) {
          const angle = [-0.23, 0.31, -0.06][j] + 0.05 * Math.sin(t * 0.57 + j);
          function point(v) {
            const a = radius * (1 - j * 0.125) * Math.cos(v),
              b = (23 + j * 6) * Math.sin(v);
            return [
              a * Math.cos(angle) - b * Math.sin(angle),
              a * Math.sin(angle) + b * Math.cos(angle),
            ];
          }
          path(
            Array.from({ length: 81 }, (_, i) =>
              point(Math.PI * (i / 80 + (front ? 0 : 1))),
            ),
            false,
          );
          ctx.lineWidth = 0.8;
          ctx.strokeStyle = front ? "#67ffdf51" : "#58badf44";
          ctx.stroke();
          for (let i = 0; i < 3; i++) {
            const v = (t * (0.65 + j * 0.21) + j * 2.1 + (i * tau) / 3) % tau;
            if (v < Math.PI !== front) continue;
            const [a, b] = point(v);
            glow(a, b, 10, "#40ffdbaa");
            ctx.fillStyle = "#cafff4";
            ctx.beginPath();
            ctx.arc(a, b, 1.9, 0, tau);
            ctx.fill();
          }
        }
      }
      orbit(false);
      const ring = (size, z) =>
        outline.map(([a, b]) => project(a * size, b * size, z));
      const back = ring(0.97, -11),
        edge = ring(1, 5),
        face = ring(0.89, 10);
      path(back);
      ctx.fillStyle = "#07353f";
      ctx.fill();
      function band(bottom, top, metal) {
        top.forEach((p, i) => {
          const n = (i + 1) % top.length;
          path([bottom[i], bottom[n], top[n], p]);
          const light = Math.round(
            (metal ? 62 : 28) +
              (metal ? 23 : 13) * Math.cos(i * 0.88 + yaw * 3),
          );
          ctx.strokeStyle = ctx.fillStyle = "hsl(169,75%," + light + "%)";
          ctx.lineWidth = 0.5;
          ctx.fill();
          ctx.stroke();
        });
      }
      band(back, edge, false);
      band(edge, face, true);
      const g = ctx.createLinearGradient(-48, -54, 42, 58);
      g.addColorStop(0, "#41cfb3");
      g.addColorStop(0.38, "#08786e");
      g.addColorStop(0.8, "#063441");
      g.addColorStop(1, "#13917c");
      path(face);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = "#c2fff3";
      ctx.lineWidth = 1;
      ctx.stroke();
      face.forEach((p, i) => {
        path([p, face[(i + 1) % face.length], project(0, 0, 21)]);
        ctx.fillStyle =
          "rgba(118,255,218," + (0.09 + 0.09 * Math.cos(i * 0.48 + t)) + ")";
        ctx.fill();
      });
      path(ring(0.79, 11));
      ctx.strokeStyle = "#87ffe580";
      ctx.lineWidth = 0.7;
      ctx.stroke();
      path(
        [project(-18, 0, 23), project(-5, 13, 24), project(20, -15, 23)],
        false,
      );
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#d6fff4";
      ctx.shadowBlur = 12;
      ctx.shadowColor = "#40ffcc";
      ctx.stroke();
      ctx.shadowBlur = 0;
      orbit(true);
      ctx.restore();
    }
    function tick(now) {
      if (!visible || reduced) return;
      if (now - last >= 32) {
        time += Math.min(50, now - last) * 0.001 * (scanning.current ? 2 : 1);
        last = now;
        x += (px - x) * 0.1;
        y += (py - y) * 0.1;
        render();
      }
      frame = requestAnimationFrame(tick);
    }
    const move = (e) => {
      if (e.pointerType === "touch") return;
      const box = hero.getBoundingClientRect();
      px = (2 * (e.clientX - box.left)) / box.width - 1;
      py = (2 * (e.clientY - box.top)) / box.height - 1;
    };
    const reset = () => {
      px = py = 0;
    };
    const size = new ResizeObserver(resize);
    size.observe(canvas);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible && !reduced) frame = requestAnimationFrame(tick);
    });
    observer.observe(canvas);
    resize();
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", reset);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      observer.disconnect();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", reset);
    };
  }, [reduced]);
  return <canvas aria-hidden="true" className="shield-scene" ref={ref} />;
}

export function DepthCard({ children }) {
  const reduced = useReducedMotion();
  function tilt(event) {
    if (reduced || event.pointerType === "touch") return;
    const el = event.currentTarget,
      box = el.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width,
      y = (event.clientY - box.top) / box.height;
    el.style.setProperty(
      "--tilt",
      "perspective(700px) rotateX(" +
        (4 - 8 * y) +
        "deg) rotateY(" +
        (10 * x - 5) +
        "deg) translateZ(6px)",
    );
    el.style.setProperty("--light-x", x * 100 + "%");
    el.style.setProperty("--light-y", y * 100 + "%");
  }
  return (
    <Card
      className="panel stat-card depth-card"
      onPointerMove={tilt}
      onPointerLeave={(e) => e.currentTarget.style.removeProperty("--tilt")}
    >
      {children}
    </Card>
  );
}
