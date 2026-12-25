import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Input } from "./ui/Input";
export function Background() {
  const ref = useRef(null),
    reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    let active = true,
      instance;
    import("./particles")
      .then(async ({ mount }) => {
        if (!active) return;
        instance = await mount(ref.current);
        if (!active) instance.destroy();
      })
      .catch(() => {});
    return () => {
      active = false;
      instance?.destroy();
    };
  }, [reduced]);
  return <div ref={ref} className="network" aria-hidden="true" />;
}

export function Palette({ options, close }) {
  const [query, edit] = useState("");
  const list = options.filter(([name]) =>
    name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="modal-backdrop" onClick={close}>
      <section
        role="dialog"
        aria-label="Quick actions"
        className="panel extra palette"
        onClick={(e) => e.stopPropagation()}
      >
        <Input
          autoFocus
          className="field"
          aria-label="Search actions"
          placeholder="Search pages and actions…"
          value={query}
          onChange={(e) => edit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && list.length) {
              close();
              list[0][1]();
            }
          }}
        />
        {list.map(([name, action]) => (
          <button
            key={name}
            className="answer"
            onClick={() => {
              close();
              action();
            }}
          >
            {name}
          </button>
        ))}
        {!list.length && <p>No matching action</p>}
        <button className="text-button" onClick={close}>
          Close · Esc
        </button>
      </section>
    </div>
  );
}

export { pdf } from "./report.js";
