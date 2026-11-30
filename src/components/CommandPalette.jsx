import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { links, navLinks, particleThemes, projects, sceneSections } from "../constants";
import {
  copyText,
  emit,
  EVENTS,
  morphTo,
  scrollToSection,
  setTheme,
  shockwave,
  supernova,
  toggleClaude,
  playGame,
  toggleSwarm,
} from "../utils/events";
import { isModKey, isTyping, shortcut } from "../utils/platform";

const openTerminal = () => {
  scrollToSection("about");
  setTimeout(() => {
    const input = document.getElementById("terminal-input");
    input?.scrollIntoView({ behavior: "smooth", block: "center" });
    input?.focus({ preventScroll: true });
  }, 600);
};

const COMMANDS = [
  ...navLinks.map((l) => ({ group: "Go to", label: l.title, run: () => scrollToSection(l.id) })),
  { group: "Go to", label: "Top", run: () => window.scrollTo({ top: 0, behavior: "smooth" }) },
  ...projects.map((p) => ({
    group: "Projects",
    label: p.name,
    hint: p.kind,
    run: () => {
      scrollToSection("projects");
      setTimeout(() => emit(EVENTS.openProject, p.name), 500);
    },
  })),
  {
    group: "Actions",
    label: "Copy email address",
    hint: links.email,
    run: () => copyText(links.email, "Email copied"),
  },
  { group: "Actions", label: "Write me a message", hint: "contact", run: () => scrollToSection("contact") },
  { group: "Actions", label: "Open résumé", hint: "new tab", run: () => window.open(links.cv, "_blank", "noopener") },
  {
    group: "Actions",
    label: "Open GitHub",
    hint: "new tab",
    run: () => window.open(links.github, "_blank", "noopener"),
  },
  { group: "Actions", label: "Open the terminal", hint: "about", run: openTerminal },
  { group: "Play", label: "Play: Ship It, build 5 features", hint: "game", run: playGame },
  { group: "Claude", label: "Claude colours for the 3D", hint: "✳", run: () => toggleClaude() },
  { group: "Claude", label: "Replay: Claude crew builds the page", hint: "intro", run: () => toggleSwarm() },
  { group: "3D", label: "Shockwave", hint: "click", run: shockwave },
  { group: "3D", label: "Supernova", hint: "double-click", run: supernova },
  ...sceneSections.map((s, i) => ({ group: "3D", label: `Morph into ${s.shape}`, run: () => morphTo(i) })),
  ...particleThemes.map((t, i) => ({ group: "3D", label: `Theme: ${t.name}`, run: () => setTheme(i) })),
  { group: "3D", label: "Pause / resume particles", run: () => emit(EVENTS.effects) },
];

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const returnFocus = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      // Ctrl+K on Windows/Linux, ⌘K on Mac; "/" too when not typing in a field.
      if (isModKey(e) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(document.activeElement)) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(EVENTS.palette, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(EVENTS.palette, onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement;
      setQuery("");
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else {
      returnFocus.current?.focus?.({ preventScroll: true });
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMMANDS.filter((c) => !q || `${c.group} ${c.label}`.toLowerCase().includes(q));
  }, [query]);

  // Keep the highlighted command visible while arrowing through a long list.
  useEffect(() => {
    if (open) document.getElementById(`cmd-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const choose = (cmd) => {
    setOpen(false);
    // Let the dialog close before scrolling or opening tabs.
    setTimeout(cmd.run, 60);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      choose(results[active]);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-start justify-center bg-ink/85 px-4 pt-[15vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command menu"
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <span className="font-mono text-mint" aria-hidden="true">
                ›
              </span>
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                placeholder="Where to? Type a command…"
                aria-label="Search commands"
                aria-controls="palette-results"
                aria-activedescendant={results[active] ? `cmd-${active}` : undefined}
                className="h-14 w-full bg-transparent text-text outline-none placeholder:text-muted focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted">esc</kbd>
            </div>
            <ul id="palette-results" role="listbox" className="max-h-80 overflow-y-auto p-2">
              {results.map((cmd, i) => (
                <li
                  key={`${cmd.group}-${cmd.label}`}
                  id={`cmd-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(cmd)}
                  className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm ${
                    i === active ? "bg-raised text-mint" : "text-text"
                  }`}
                >
                  <span>
                    <span className="mr-2 font-mono text-[11px] text-muted">{cmd.group}</span>
                    {cmd.label}
                  </span>
                  {cmd.hint && <span className="font-mono text-[11px] text-muted">{cmd.hint}</span>}
                </li>
              ))}
              {!results.length && (
                <li className="px-3 py-6 text-center text-sm text-muted">Nothing matches “{query}”.</li>
              )}
            </ul>
            <p className="border-t border-line px-4 py-2 font-mono text-[11px] text-muted">
              ↑↓ to move · Enter to run · {shortcut("K")} or / to open · Esc to close
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
