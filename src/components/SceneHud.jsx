import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { particleThemes, sceneSections } from "../constants";
import { useSceneState } from "../hooks";
import { emit, EVENTS, setTheme, shockwave, supernova } from "../utils/events";
import { shortcut } from "../utils/platform";

function readOpen() {
  try {
    return localStorage.getItem("hud") === "open";
  } catch {
    return false;
  }
}

// Bottom-right pill showing what the particles are forming; expands into controls on demand,
// so it never sits on top of content like the contact form.
export default function SceneHud({ effects }) {
  const { shape, theme, forced } = useSceneState();
  const [open, setOpen] = useState(readOpen);
  const label = effects ? sceneSections[shape]?.shape : "3D paused";

  const toggle = () =>
    setOpen((o) => {
      try {
        localStorage.setItem("hud", o ? "closed" : "open");
      } catch {
        /* storage unavailable: remember for this visit only */
      }
      return !o;
    });

  const chip = "chip hover:border-mint/60 hover:text-mint disabled:opacity-40";

  return (
    <aside
      aria-label="3D scene controls"
      className="fixed bottom-5 right-5 z-20 hidden font-mono text-[11px] text-muted lg:block"
    >
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className="mb-2 w-[260px] rounded-lg border border-line bg-ink/95 p-3 leading-5"
          >
            <p>
              theme <span className="text-text">{particleThemes[theme].name}</span>
              {forced && effects && " · shape picked"}
            </p>
            <p>click · double-click · drag to spin</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="button" onClick={shockwave} disabled={!effects} className={chip}>
                shock
              </button>
              <button type="button" onClick={supernova} disabled={!effects} className={chip}>
                supernova
              </button>
              <button type="button" onClick={() => setTheme()} disabled={!effects} className={chip}>
                theme
              </button>
              <button type="button" onClick={() => emit(EVENTS.effects)} className={chip}>
                {effects ? "pause 3D" : "resume 3D"}
              </button>
              <button type="button" onClick={() => emit(EVENTS.palette)} className={chip}>
                {shortcut("K")}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="ml-auto flex items-center gap-2 rounded-full border border-line bg-ink/95 px-3 py-1.5 transition-colors hover:border-mint/60 hover:text-text"
      >
        <span className={effects ? "text-mint" : "text-muted"} aria-hidden="true">
          ●
        </span>
        <span className="text-text">{label}</span>
        <span aria-hidden="true">{open ? "▾" : "▴"}</span>
        <span className="sr-only">{open ? "Hide 3D controls" : "Show 3D controls"}</span>
      </button>
    </aside>
  );
}
