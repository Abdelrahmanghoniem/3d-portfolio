import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useFocus } from "../context";
import Matrix from "./terminal/Matrix";
import { complete, out, PROGRAMS, run } from "./terminal/commands";

const toneClass = { accent: "text-mint", muted: "text-muted", error: "text-amber", claude: "text-claude" };
const WELCOME = [
  out("portfolio-zsh 2.0 · this terminal really works", "accent"),
  { text: "type 'help', or click a suggestion below", tone: "muted" },
];
const SUGGESTIONS = ["help", "neofetch", "hire", "guess", "skill react", "morph helix", "matrix"];
let nextId = 0;
// Each printed line fades in a beat after the previous one, so output reads like it is being typed.
const withIds = (lines) => lines.map((l, i) => ({ ...l, id: nextId++, delay: Math.min(i * 18, 600) }));

function Line({ line, onRun }) {
  const anim = { style: { animationDelay: `${line.delay ?? 0}ms` } };
  if (line.prompt !== undefined) {
    return (
      <p {...anim} className="term-line text-text">
        <span className="text-mint">➜</span> <span className="text-indigo">{line.where}</span> {line.prompt}
      </p>
    );
  }
  const tone = toneClass[line.tone] ?? "text-text/85";
  if (line.run) {
    return (
      <button
        type="button"
        onClick={() => onRun(line.run)}
        {...anim}
        className={`term-line block w-full whitespace-pre-wrap break-words rounded px-1 -mx-1 text-left transition-colors hover:bg-mint/10 hover:text-mint ${tone}`}
      >
        {line.text}
      </button>
    );
  }
  if (line.href) {
    return (
      <a
        href={line.href}
        target="_blank"
        rel="noopener noreferrer"
        {...anim}
        className={`term-line block underline decoration-line underline-offset-4 hover:text-mint ${tone}`}
      >
        {line.text}
      </a>
    );
  }
  return (
    <p
      {...anim}
      className={`term-line ${line.pre ? "whitespace-pre leading-5" : "whitespace-pre-wrap"} break-words ${tone}`}
    >
      {line.text}
    </p>
  );
}

export default function Terminal() {
  const { setFocus } = useFocus();
  const [lines, setLines] = useState(() => withIds(WELCOME));
  const [input, setInput] = useState("");
  const [history, setHistory] = useState([]);
  const [cursor, setCursor] = useState(-1);
  const [program, setProgram] = useState(null); // { name, state, prompt }
  const [windowState, setWindowState] = useState("open"); // open | minimized | maximized | closed
  const [matrix, setMatrix] = useState(false);
  const [shaking, setShaking] = useState(false);
  const inputRef = useRef(null);
  const scrollRef = useRef(null);

  const print = useCallback((items) => {
    setLines((l) => [...l, ...withIds(items)].slice(-300));
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines, windowState]);

  // Esc leaves full screen.
  useEffect(() => {
    if (windowState !== "maximized") return;
    const onKey = (e) => e.key === "Escape" && setWindowState("open");
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [windowState]);

  const focusInput = () => inputRef.current?.focus({ preventScroll: true });

  const submit = useCallback(
    (raw) => {
      const value = raw.trim();
      const where = program ? program.prompt.replace("›", "") : "~";
      setInput("");
      setCursor(-1);

      if (program) {
        print([{ prompt: value, where }]);
        if (/^(quit|exit|q)$/i.test(value)) {
          setProgram(null);
          print([out("left the program.", "muted")]);
          return;
        }
        const result = PROGRAMS[program.name].step(program.state, value);
        print(result.lines);
        setProgram(result.done ? null : { ...program, state: result.state, prompt: result.prompt ?? program.prompt });
        return;
      }

      if (value) setHistory((h) => [...h.filter((x) => x !== value), value].slice(-50));
      if (value.toLowerCase() === "clear") {
        setLines([]);
        return;
      }
      print([{ prompt: value, where }]);
      const ctx = {
        setFocus,
        history,
        close: () => setWindowState("closed"),
        matrix: () => setMatrix(true),
        shake: () => {
          setShaking(true);
          setTimeout(() => setShaking(false), 600);
        },
        start: (name) => {
          const p = PROGRAMS[name];
          setProgram({ name, state: p.start(), prompt: p.prompt });
          return p.intro;
        },
      };
      print(run(value, ctx));
    },
    [program, history, print, setFocus],
  );

  const runClicked = (command) => {
    submit(command);
    focusInput();
  };

  const ghost = program ? "" : complete(input);

  const onKeyDown = (e) => {
    const el = e.currentTarget;
    if (e.key === "ArrowUp" && history.length && !program) {
      e.preventDefault();
      const next = cursor < 0 ? history.length - 1 : Math.max(cursor - 1, 0);
      setCursor(next);
      setInput(history[next]);
    } else if (e.key === "ArrowDown" && cursor >= 0) {
      e.preventDefault();
      const next = cursor + 1;
      setCursor(next >= history.length ? -1 : next);
      setInput(next >= history.length ? "" : history[next]);
    } else if ((e.key === "Tab" || (e.key === "ArrowRight" && el.selectionStart === input.length)) && ghost) {
      e.preventDefault();
      setInput(ghost);
    } else if (e.key === "Tab" && input) {
      e.preventDefault();
    } else if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      setLines([]);
    } else if (e.ctrlKey && e.key.toLowerCase() === "c" && el.selectionStart === el.selectionEnd) {
      // Ctrl+C with nothing selected cancels, like a shell; with a selection it still copies.
      e.preventDefault();
      print([{ prompt: `${input}^C`, where: program ? "…" : "~" }]);
      setInput("");
      if (program) {
        setProgram(null);
        print([out("program cancelled.", "muted")]);
      }
    }
  };

  if (windowState === "closed") {
    return (
      <button
        type="button"
        onClick={() => {
          setWindowState("open");
          setTimeout(focusInput, 50);
        }}
        className="card spot flex w-full items-center justify-between p-4 text-left font-mono text-sm text-muted hover:text-mint"
      >
        <span>
          <span className="text-mint">➜</span> terminal closed. click to reopen
        </span>
        <span aria-hidden="true">▢</span>
      </button>
    );
  }

  const maximized = windowState === "maximized";
  const body = (
    <motion.div
      layout
      animate={shaking ? { x: [0, -10, 10, -8, 8, -4, 0] } : { x: 0 }}
      transition={{ duration: 0.5 }}
      className={`card flex flex-col overflow-hidden !bg-[#0a0e14]/95 ${maximized ? "fixed inset-3 z-[55] sm:inset-8" : "relative"}`}
      role={maximized ? "dialog" : undefined}
      aria-modal={maximized || undefined}
      aria-label="Interactive terminal"
    >
      <div
        className="flex select-none items-center gap-2 border-b border-line bg-raised/80 px-4 py-2.5"
        onDoubleClick={() => setWindowState(maximized ? "open" : "maximized")}
        title="Double-click to maximise"
      >
        <button
          type="button"
          aria-label="Close terminal"
          onClick={() => setWindowState("closed")}
          className="h-3 w-3 rounded-full bg-[#ff5f57] hover:brightness-125"
        />
        <button
          type="button"
          aria-label={windowState === "minimized" ? "Restore terminal" : "Minimise terminal"}
          onClick={() => setWindowState(windowState === "minimized" ? "open" : "minimized")}
          className="h-3 w-3 rounded-full bg-[#febc2e] hover:brightness-125"
        />
        <button
          type="button"
          aria-label={maximized ? "Exit full screen" : "Full screen"}
          onClick={() => setWindowState(maximized ? "open" : "maximized")}
          className="h-3 w-3 rounded-full bg-[#28c840] hover:brightness-125"
        />
        <span className="ml-3 truncate font-mono text-xs text-muted">
          guest@ghoniem.dev — {program ? program.name : "zsh"}
          {maximized && " · esc to exit"}
        </span>
      </div>

      <AnimatePresence initial={false}>
        {windowState !== "minimized" && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
            className="relative flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            {matrix && <Matrix onDone={() => setMatrix(false)} />}
            <div
              ref={scrollRef}
              onClick={(e) => !window.getSelection()?.toString() && e.target === e.currentTarget && focusInput()}
              className={`overflow-y-auto p-4 font-mono text-[13px] leading-6 ${maximized ? "flex-1" : "h-56 sm:h-80"}`}
              aria-live="polite"
            >
              {lines.map((line) => (
                <Line key={line.id} line={line} onRun={runClicked} />
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(input);
                }}
                className="flex items-center gap-2"
              >
                <label htmlFor="terminal-input" className="shrink-0">
                  <span className="text-mint">➜</span>{" "}
                  <span className="text-indigo">{program ? program.prompt : "~"}</span>
                  <span className="sr-only">Terminal command</span>
                </label>
                <div className="relative w-full">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 whitespace-pre text-muted/50"
                  >
                    <span className="invisible">{input}</span>
                    {ghost.toLowerCase().startsWith(input.toLowerCase())
                      ? ghost.slice(input.length)
                      : ghost && `  → ${ghost}`}
                  </span>
                  <input
                    id="terminal-input"
                    ref={inputRef}
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value);
                      setCursor(-1);
                    }}
                    onKeyDown={onKeyDown}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck="false"
                    className="relative w-full bg-transparent text-text caret-mint outline-none focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                    placeholder={program ? "" : "type a command…"}
                  />
                </div>
              </form>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
              <span className="font-mono text-xs text-muted">try:</span>
              {(program ? ["quit"] : SUGGESTIONS).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => runClicked(s)}
                  className="chip hover:border-mint/60 hover:text-mint"
                >
                  {s}
                </button>
              ))}
              <span className="ml-auto hidden font-mono text-[11px] text-muted sm:inline">
                <kbd>Tab</kbd> complete · <kbd>↑</kbd>
                <kbd>↓</kbd> history · <kbd>Ctrl</kbd>+<kbd>L</kbd> clear
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );

  // Keep the page layout steady while the terminal floats full screen.
  return maximized ? (
    <>
      <div className="h-[26rem] rounded-2xl border border-dashed border-line" aria-hidden="true" />
      <div className="fixed inset-0 z-[54] bg-ink/90" onClick={() => setWindowState("open")} aria-hidden="true" />
      {body}
    </>
  ) : (
    body
  );
}
