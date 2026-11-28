import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { claude } from "../../constants";
import { useClaudeMode } from "../../hooks";
import { toggleClaude } from "../../utils/events";
import Section from "../Section";
import BugHunt from "./BugHunt";
import Spark from "./Spark";

// "Built with Claude" button: opens a short card on how I actually use Claude day to day.
function BuiltWithClaude() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const claudeMode = useClaudeMode();

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="group flex items-center gap-2 rounded-full border border-claude/60 bg-claude/10 px-4 py-2 font-mono text-sm text-claude transition-colors hover:bg-claude/20"
      >
        <Spark size={16} className="transition-transform duration-500 group-hover:rotate-90" />
        Built with Claude
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="How I build with Claude"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            // Opens to the right on phones (the button sits on the left there), to the left on wide screens.
            className="absolute left-0 z-40 mt-3 w-[min(340px,calc(100vw-2rem))] rounded-2xl border border-claude/40 bg-surface p-5 shadow-2xl lg:left-auto lg:right-0"
          >
            <p className="flex items-center gap-2 font-medium text-text">
              <Spark size={18} /> {claude.headline}
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {claude.points.map((p) => (
                <li key={p} className="flex gap-2">
                  <span className="text-claude">▹</span>
                  {p}
                </li>
              ))}
            </ul>
            <button
              type="button"
              role="switch"
              aria-checked={claudeMode}
              onClick={() => toggleClaude()}
              className="mt-4 flex w-full items-center justify-between rounded-xl border border-line bg-raised px-4 py-2.5 text-left text-sm text-text hover:border-claude/60"
            >
              Paint the 3D in Claude colours
              <span
                className={`relative h-5 w-9 rounded-full transition-colors ${claudeMode ? "bg-claude" : "bg-line"}`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-text transition-transform ${claudeMode ? "translate-x-4" : "translate-x-0.5"}`}
                />
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ClaudeSection() {
  return (
    <Section id="claude" index="05" eyebrow="built with claude" title="Can you find the bug before Claude?">
      <div className="-mt-6 mb-8 flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-2xl text-muted">
          I build with Claude Code every day. Race it through six real bugs from my stack, each in your own editor. Yes,
          you can grab its cursor.
        </p>
        <BuiltWithClaude />
      </div>

      <BugHunt />

      <p className="mt-3 font-mono text-[11px] text-muted">
        Claude&apos;s moves in this game are simulated · best times are saved in your browser
      </p>
    </Section>
  );
}
