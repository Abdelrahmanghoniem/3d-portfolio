import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { shockwave, supernova } from "../../utils/events";
import { BUGS, DIFFICULTY } from "./bugs";
import { AgentCursor, Code } from "./shared";
import { Cancelled, MOVE_SECONDS, pointIn } from "./stage";

const THINKING = ["reading…", "hmm…", "checking types…", "following the data…", "looks fine…", "wait…"];
const ANNOYED = ["Hey! Give that back 😤", "I was reading that!", "Rude. Where was I…", "Stop dragging me! 😠"];
// Claude's trash talk. Playful, never mean.
const MOCK = {
  wrong: [
    "Wrong line 😂",
    "Nope, that one's fine 🙃",
    "Are you guessing? 🎲",
    "Cold. Ice cold 🧊",
    "So close… not really 😏",
  ],
  yank: ["My turn! 😈", "Mine now 😏", "Hands off the code 🧲", "Gotcha!", "Borrowing your mouse 🐭"],
  blocked: ["Can't click, I've got you 😏", "Patience, human 😌"],
  dodge: ["Too slow! 🏃", "Missed me 😜", "Nice try!", "Catch me if you can 💨"],
  shield: ["Shield's up 🛡️", "Not again 🛡️"],
  broke: ["Nope! I broke free 💪", "Can't hold me 😎", "Escaped! 🕊️"],
  skip: ["Giving up already? 😏", "I'll take that point, thanks 🏆", "Too hard? The next one's worse 😈"],
  claudeWins: ["Too slow 😴", "Beat you to it ⚡", "Easy one 😎", "Should've grabbed me 😜"],
  noPower: ["Out of juice? 🔋😏", "No power left, no holding 😎"],
  next: ["Round two, let's go 😈", "Warmed up now 🔥", "Bet you can't beat me again", "Faster this time? 😏"],
};
const HOLD_POWER = 3000; // ms of holding Claude you get per round
const say = (list) => list[Math.floor(Math.random() * list.length)];

function readBest() {
  try {
    return JSON.parse(localStorage.getItem("bughunt-best") ?? "{}");
  } catch {
    return {};
  }
}

function Window({ title, tone, status, children, stageRef, className = "", ...rest }) {
  return (
    <div
      ref={stageRef}
      className={`card relative flex flex-col overflow-hidden !bg-[#0a0e14] ${tone === "you" ? "!border-mint/40" : "!border-claude/40"} ${className}`}
      {...rest}
    >
      <div className="flex items-center gap-2 border-b border-line bg-raised/80 px-4 py-2.5">
        <span className={`h-2 w-2 rounded-full ${tone === "you" ? "bg-mint" : "bg-claude"}`} />
        <span className={`font-mono text-xs font-semibold ${tone === "you" ? "text-mint" : "text-claude"}`}>
          {title}
        </span>
        <span className="ml-auto truncate font-mono text-[11px] text-muted">{status}</span>
      </div>
      {children}
    </div>
  );
}

// The visitor's own cursor inside their editor. Drawn on screen so Claude can "grab" it during a race
// (a web page can't move the real mouse pointer).
function YouCursor({ x, y, yank }) {
  return (
    <motion.div
      className="pointer-events-none absolute left-0 top-0 z-30"
      initial={false}
      animate={{ x: x + (yank?.dx ?? 0), y: y + (yank?.dy ?? 0), rotate: yank ? -18 : 0 }}
      transition={yank ? { type: "spring", stiffness: 520, damping: 16 } : { duration: 0 }}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={yank ? "drop-shadow-[0_0_8px_#d97757]" : ""}
      >
        <path
          d="M3 2 L20 11 L12.5 13 L9 21 Z"
          fill={yank ? "#d97757" : "#5eead4"}
          stroke="#06080c"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`absolute left-5 top-5 whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink ${
          yank ? "bg-claude" : "bg-mint"
        }`}
      >
        {yank ? "Claude has you!" : "You"}
      </span>
    </motion.div>
  );
}

/**
 * "Spot the bug before Claude does". The visitor and Claude each get their own copy of the snippet.
 * - Claude reads line by line; the visitor clicks the broken line in theirs (or presses its number).
 * - The visitor can grab Claude's cursor to stall it. Claude fights back: it dodges, breaks free after
 *   about a second, shields itself, and every few seconds grabs the visitor's cursor for 300–500 ms.
 * - It's a race: "next bug" and "skip" start the next round straight away, and Claude trash-talks throughout.
 */
export default function BugHunt() {
  const claudeRef = useRef(null);
  const userRef = useRef(null);
  const runId = useRef(0);
  const startedAt = useRef(0);
  const heldRef = useRef(false);
  const readingRef = useRef(-1);
  const dragsRef = useRef(0);
  const holdPausedMs = useRef(0);
  const cursorRef = useRef(null);
  const yankRef = useRef(false);
  const shieldUntil = useRef(0);
  const dodgeAt = useRef(0);
  const timers = useRef(new Set());
  const holdRef = useRef(null); // release() of the current hold
  const powerRef = useRef(HOLD_POWER);

  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState("ready"); // ready | racing | won | lost | finished
  const [lines, setLines] = useState(BUGS[0].lines);
  const [score, setScore] = useState({ you: 0, claude: 0 });
  const [difficulty, setDifficulty] = useState("normal");
  const [wrong, setWrong] = useState([]);
  const [hint, setHint] = useState(false);
  const [reading, setReading] = useState(-1);
  const [fixed, setFixed] = useState(false);
  const [time, setTime] = useState(null);
  const [best, setBest] = useState(readBest);
  const [cursor, setCursorState] = useState(null);
  const [held, setHeld] = useState(false);
  const [shield, setShield] = useState(false);
  const [yank, setYank] = useState(null);
  const [ptr, setPtr] = useState({ x: 0, y: 0, in: false, mouse: false });
  const [bubble, setBubble] = useState("");
  const [clickKey, setClickKey] = useState(0);
  const [power, setPower] = useState(HOLD_POWER);
  const [stolen, setStolen] = useState(0); // seconds Claude lost to being dragged this round

  const bug = BUGS[round % BUGS.length];
  const racing = phase === "racing";
  const done = phase === "won" || phase === "lost";

  const setCursor = useCallback((p) => {
    if (!p) return;
    cursorRef.current = p;
    setCursorState(p);
  }, []);

  const endHold = useCallback(() => holdRef.current?.(false, true), []);

  // setTimeout that is cleared automatically when the game unmounts.
  const later = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
    return id;
  }, []);

  // On unmount: cancel any running race and pending timers.
  useEffect(() => {
    const all = timers.current;
    const run = runId;
    return () => {
      run.current++;
      all.forEach(clearTimeout);
    };
  }, []);

  // Claude points just past the end of a line in its own window, so it never covers the code.
  const pointAtLine = useCallback((i) => {
    const stage = claudeRef.current;
    const el = stage?.querySelector(`[data-cline="${i}"]`);
    const p = pointIn(stage, el, "start");
    const code = el?.querySelector("[data-code]");
    if (!p || !code) return p;
    const s = stage.getBoundingClientRect();
    const x = Math.min(code.getBoundingClientRect().right - s.left + 18, s.width - 30);
    return { ...p, x, flip: x > s.width - 250 };
  }, []);

  const park = useCallback(() => {
    const stage = claudeRef.current;
    setCursor(pointIn(stage, stage?.querySelector("[data-park]")));
  }, [setCursor]);

  useEffect(() => {
    park();
    const observer = new ResizeObserver(
      () => !heldRef.current && (readingRef.current >= 0 ? setCursor(pointAtLine(readingRef.current)) : park()),
    );
    if (claudeRef.current) observer.observe(claudeRef.current);
    return () => observer.disconnect();
  }, [park, pointAtLine, setCursor]);

  // Waits in real time. While a visitor holds Claude's cursor the clock stops;
  // once they let go, Claude has to walk back to the line it was reading.
  const sleep = useCallback(
    async (ms, token) => {
      let left = ms;
      let last = performance.now();
      let wasHeld = false;
      while (left > 0) {
        if (token !== runId.current) throw new Cancelled();
        await new Promise((r) => setTimeout(r, 40));
        const now = performance.now();
        if (heldRef.current) {
          holdPausedMs.current += now - last;
          wasHeld = true;
        } else if (wasHeld) {
          wasHeld = false;
          const back = readingRef.current >= 0 ? pointAtLine(readingRef.current) : null;
          if (back) setCursor(back);
          const returnUntil = performance.now() + MOVE_SECONDS * 1000 + 350;
          while (performance.now() < returnUntil && !heldRef.current) {
            if (token !== runId.current) throw new Cancelled();
            await new Promise((r) => setTimeout(r, 40));
          }
          holdPausedMs.current += MOVE_SECONDS * 1000 + 350;
          setStolen(holdPausedMs.current / 1000);
        } else {
          left -= now - last;
        }
        last = performance.now();
      }
      if (token !== runId.current) throw new Cancelled();
    },
    [pointAtLine, setCursor],
  );

  // After a round, Claude types the fix in its window, and the visitor's copy updates too.
  const typeFix = useCallback(
    async (token, b) => {
      readingRef.current = b.bug;
      setCursor(pointAtLine(b.bug));
      await sleep(MOVE_SECONDS * 1000, token);
      setClickKey((k) => k + 1);
      for (let i = 0; i <= b.fix.length; i += 2) {
        const chunk = b.fix.slice(0, i + 2);
        setLines((ls) => ls.map((l, n) => (n === b.bug ? chunk : l)));
        await sleep(14, token);
      }
      setFixed(true);
    },
    [pointAtLine, setCursor, sleep],
  );

  // Claude grabs the visitor's cursor for 300–500 ms: it gets yanked toward Claude's side and can't click.
  const attack = useCallback(() => {
    if (heldRef.current || yankRef.current) return;
    const duration = 300 + Math.random() * 200;
    yankRef.current = true;
    setYank({ dx: 70 + Math.random() * 60, dy: (Math.random() - 0.5) * 70 });
    setBubble(say(MOCK.yank));
    setClickKey((k) => k + 1);
    later(() => {
      yankRef.current = false;
      setYank(null);
    }, duration);
  }, [later]);

  // While racing, Claude attacks every 2.5–4.5 s.
  useEffect(() => {
    if (!racing) return;
    let id;
    const schedule = (ms) => {
      id = setTimeout(() => {
        attack();
        schedule(2500 + Math.random() * 2000);
      }, ms);
    };
    schedule(1800 + Math.random() * 1500);
    return () => clearTimeout(id);
  }, [racing, round, attack]);

  // Claude's side of the race: read its copy top to bottom, then click the broken line.
  const claudeRace = useCallback(
    async (token, b, r) => {
      const { read } = DIFFICULTY[difficulty];
      try {
        await sleep(500, token);
        for (let i = 0; i <= b.bug; i++) {
          // Never move on to the next line while someone is holding Claude's cursor.
          if (heldRef.current) await sleep(1, token);
          readingRef.current = i;
          setReading(i);
          if (!heldRef.current) setCursor(pointAtLine(i));
          if (i % 2 === 0 && !yankRef.current) setBubble(THINKING[(i + r) % THINKING.length]);
          await sleep(read * (0.8 + Math.random() * 0.4), token);
        }
        setClickKey((k) => k + 1);
        await sleep(250, token);
        const next = ++runId.current;
        endHold();
        yankRef.current = false;
        setYank(null);
        setPhase("lost");
        setReading(-1);
        setScore((s) => ({ ...s, claude: s.claude + 1 }));
        setBubble(say(MOCK.claudeWins));
        await typeFix(next, b);
      } catch (err) {
        if (!(err instanceof Cancelled)) throw err;
      }
    },
    [difficulty, endHold, pointAtLine, setCursor, sleep, typeFix],
  );

  // Start round r right away (used by Start, Next and Skip: it's a race, nobody waits for animations).
  const startRound = (r, taunt) => {
    const b = BUGS[r % BUGS.length];
    const token = ++runId.current;
    endHold();
    yankRef.current = false;
    readingRef.current = -1;
    powerRef.current = HOLD_POWER;
    setPower(HOLD_POWER);
    shieldUntil.current = 0;
    setShield(false);
    holdPausedMs.current = 0;
    dragsRef.current = 0;
    setHeld(false);
    setYank(null);
    setRound(r);
    setLines(b.lines);
    setWrong([]);
    setHint(false);
    setFixed(false);
    setTime(null);
    setStolen(0);
    setReading(-1);
    setBubble(taunt ?? "Ready… go!");
    setPhase("racing");
    startedAt.current = performance.now();
    claudeRace(token, b, r);
  };

  const finish = () => {
    runId.current++;
    endHold();
    yankRef.current = false;
    setYank(null);
    setPhase("finished");
    park();
  };

  const advance = (taunt) => ((round + 1) % BUGS.length === 0 ? finish() : startRound(round + 1, taunt));

  useEffect(() => {
    if (phase !== "finished") return;
    setBubble(
      score.you > score.claude
        ? "Okay, you win. Rematch? 😤"
        : score.you === score.claude
          ? "A draw? Rematch 🤝"
          : "GG. Better luck next time 😎",
    );
    if (score.you > score.claude) supernova();
    // Only when the game ends, not on every score change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const skip = () => {
    if (!racing) return;
    setScore((s) => ({ ...s, claude: s.claude + 1 }));
    advance(say(MOCK.skip));
  };

  const pick = async (i) => {
    if (!racing) return;
    if (yankRef.current) {
      setBubble(say(MOCK.blocked));
      return;
    }
    if (i !== bug.bug) {
      setWrong((w) => (w.includes(i) ? w : [...w, i]));
      setBubble(say(MOCK.wrong));
      return;
    }
    const token = ++runId.current;
    endHold();
    yankRef.current = false;
    setYank(null);
    const seconds = (performance.now() - startedAt.current) / 1000;
    setTime(seconds);
    setPhase("won");
    setReading(-1);
    setScore((s) => ({ ...s, you: s.you + 1 }));
    shockwave();
    const key = `${bug.file}:${difficulty}`;
    if (!best[key] || seconds < best[key]) {
      const next = { ...best, [key]: seconds };
      setBest(next);
      try {
        localStorage.setItem("bughunt-best", JSON.stringify(next));
      } catch {
        /* storage unavailable: best time lasts this visit only */
      }
    }
    setBubble(dragsRef.current ? "You cheated… but nice catch 😅" : "Okay, nice catch 🎯");
    try {
      await typeFix(token, bug);
    } catch (err) {
      if (!(err instanceof Cancelled)) throw err;
    }
  };

  /**
   * Holding Claude, by dragging its cursor or with the Hold button / Space key.
   * Every hold drains the round's hold power (HOLD_POWER ms). Claude resists: it struggles free after
   * 1.2–1.8 s or when the power runs out, then shields itself for 1.5 s and grabs your cursor in revenge.
   * Returns a release function, or null if the hold was refused.
   */
  const startHold = (drag) => {
    if (!racing || heldRef.current) return null;
    if (performance.now() < shieldUntil.current) {
      setBubble(say(MOCK.shield));
      return null;
    }
    if (powerRef.current <= 60) {
      setBubble(say(MOCK.noPower));
      return null;
    }
    const stage = claudeRef.current;
    const startedHold = performance.now();
    heldRef.current = true;
    dragsRef.current += 1;
    setHeld(true);
    setBubble(ANNOYED[(dragsRef.current - 1) % ANNOYED.length]);

    const move = (ev) => {
      const s = stage.getBoundingClientRect();
      const x = Math.max(8, Math.min(ev.clientX - s.left, s.width - 16));
      const y = Math.max(8, Math.min(ev.clientY - s.top, s.height - 16));
      setCursor({ x, y, flip: x > s.width - 250, flipY: y > s.height - 110 });
    };
    // Drain the power bar while holding.
    const drain = setInterval(() => {
      const left = Math.max(0, powerRef.current - (performance.now() - startedHold));
      setPower(left);
    }, 50);

    let breakTimer;
    const release = (brokeFree, silent = false) => {
      if (holdRef.current !== release) return;
      clearTimeout(breakTimer);
      clearInterval(drain);
      holdRef.current = null;
      heldRef.current = false;
      setHeld(false);
      powerRef.current = Math.max(0, powerRef.current - (performance.now() - startedHold));
      setPower(powerRef.current);
      if (drag) {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
      }
      if (silent) return;
      shieldUntil.current = performance.now() + 1500;
      setShield(true);
      later(() => setShield(false), 1500);
      if (brokeFree) setBubble(powerRef.current <= 60 ? say(MOCK.noPower) : say(MOCK.broke));
      later(attack, 450);
    };
    const onUp = () => release(false);
    holdRef.current = release;
    breakTimer = later(() => release(true), Math.min(powerRef.current, 1200 + Math.random() * 600));
    if (drag) {
      move(drag);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    }
    return release;
  };

  // Dragging Claude's cursor by its (generous) grab zone.
  const grab = (e) => {
    if (!racing) return;
    e.preventDefault();
    e.stopPropagation();
    startHold(e);
  };

  // Hold button / Space key: freeze Claude in place without having to catch it.
  const holdPress = (e) => {
    e?.preventDefault?.();
    startHold(null);
  };
  const holdRelease = () => holdRef.current?.(false);

  // Claude dodges when the visitor's pointer gets close to its cursor.
  const onClaudeMove = (e) => {
    if (!racing || heldRef.current || e.pointerType !== "mouse") return;
    const c = cursorRef.current;
    const s = claudeRef.current.getBoundingClientRect();
    const px = e.clientX - s.left;
    const py = e.clientY - s.top;
    const dx = c.x - px;
    const dy = c.y - py;
    const dist = Math.hypot(dx, dy);
    const now = performance.now();
    // Dodges are occasional (1 in 4, at most every 2.5 s) so catching Claude stays possible.
    if (dist > 60 || now - dodgeAt.current < 2500 || Math.random() > 0.25) return;
    dodgeAt.current = now;
    const k = 95 / Math.max(dist, 1);
    const x = Math.max(12, Math.min(c.x + dx * k, s.width - 40));
    const y = Math.max(40, Math.min(c.y + dy * k, s.height - 30));
    setCursor({ ...c, x, y, flip: x > s.width - 250, flipY: y > s.height - 110 });
    setBubble(say(MOCK.dodge));
    later(() => {
      if (!heldRef.current && readingRef.current >= 0 && phase === "racing") setCursor(pointAtLine(readingRef.current));
    }, 550);
  };

  // Your on-screen cursor follows the real pointer inside your editor.
  const onUserMove = (e) => {
    const s = userRef.current.getBoundingClientRect();
    setPtr({ x: e.clientX - s.left, y: e.clientY - s.top, in: true, mouse: e.pointerType === "mouse" });
  };

  // Number keys pick a line in your window during a race; Space holds Claude while pressed.
  useEffect(() => {
    const onSpaceUp = (e) => e.code === "Space" && holdRelease();
    window.addEventListener("keyup", onSpaceUp);
    return () => window.removeEventListener("keyup", onSpaceUp);
  });
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Space" && phase === "racing" && !e.repeat && !e.target.closest?.("input, textarea, button")) {
        const r = claudeRef.current?.getBoundingClientRect();
        if (r && r.bottom > 0 && r.top < window.innerHeight) {
          e.preventDefault(); // don't scroll the page
          holdPress();
          return;
        }
      }
      if (phase !== "racing" || e.target.closest?.("input, textarea") || !/^[1-9]$/.test(e.key)) return;
      const rect = claudeRef.current?.getBoundingClientRect();
      if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) return;
      const i = Number(e.key) - 1;
      if (i < bug.lines.length) pick(i);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const hintRange = [bug.bug - 1, bug.bug + 1];
  const bestTime = best[`${bug.file}:${difficulty}`];
  const lineState = (i) => (done && i === bug.bug ? (fixed ? "fixed" : "found") : "");
  const showYou = racing && ptr.in && ptr.mouse;

  const codeLine = (line, i, extra = null) => (
    <>
      <span className="mr-4 w-5 shrink-0 select-none text-right text-muted/60">{i + 1}</span>
      <span data-code className="whitespace-pre">
        <Code text={line} />
      </span>
      {extra}
    </>
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div
          className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-2 font-mono text-sm"
          aria-live="polite"
          data-score
        >
          <span className="text-mint">you {score.you}</span>
          <span className="text-muted">vs</span>
          <span className="text-claude">Claude {score.claude}</span>
        </div>
        <span className="font-mono text-xs text-muted">
          round {(round % BUGS.length) + 1}/{BUGS.length} · {bug.lang} · {bug.file}
        </span>
        <div role="group" aria-label="Claude's reading speed" className="ml-auto flex gap-1">
          {Object.entries(DIFFICULTY).map(([id, d]) => (
            <button
              key={id}
              type="button"
              aria-pressed={difficulty === id}
              disabled={racing}
              onClick={() => setDifficulty(id)}
              className={`tab disabled:opacity-50 ${difficulty === id ? "!border-claude/60 !text-claude" : ""}`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative grid gap-4 lg:grid-cols-2" data-phase={phase}>
        {/* Your window: click the line you think is broken. */}
        <Window
          title="YOU"
          tone="you"
          stageRef={userRef}
          onPointerMove={onUserMove}
          onPointerLeave={() => setPtr((p) => ({ ...p, in: false }))}
          className={showYou ? "cursor-none [&_*]:!cursor-none" : ""}
          status={
            yank
              ? "✋ Claude grabbed your cursor!"
              : racing
                ? "click the buggy line"
                : done
                  ? phase === "won"
                    ? "you found it ✓"
                    : "Claude got it"
                  : "your editor"
          }
        >
          <ol
            className={`overflow-x-auto p-4 font-mono text-[12.5px] leading-7 transition ${phase === "ready" ? "select-none blur-[3px]" : ""}`}
            aria-label="Your copy of the code"
          >
            {lines.map((line, i) => {
              const state = lineState(i) || (wrong.includes(i) ? "wrong" : "");
              return (
                <li key={i}>
                  <button
                    type="button"
                    data-line={i}
                    disabled={!racing}
                    onClick={() => pick(i)}
                    aria-label={`Line ${i + 1}: ${bug.lines[i]}`}
                    className={`group flex w-max min-w-full items-center rounded px-2 text-left transition-colors ${racing ? "cursor-pointer hover:bg-mint/10" : "cursor-default"} ${
                      state === "wrong" ? "animate-[shake_0.3s] bg-amber/10" : ""
                    } ${state === "found" ? "bg-amber/15" : ""} ${state === "fixed" ? "bg-mint/15" : ""} ${
                      hint && racing && i >= hintRange[0] && i <= hintRange[1] ? "ring-1 ring-mint/50" : ""
                    }`}
                  >
                    {codeLine(
                      line,
                      i,
                      state === "wrong" ? (
                        <span className="ml-auto pl-3 text-amber">✗</span>
                      ) : state === "fixed" ? (
                        <span className="ml-auto pl-3 text-mint">✓</span>
                      ) : null,
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line px-4 py-2.5 font-mono text-xs text-muted">
            {racing ? (
              <>
                <span>
                  {wrong.length} wrong · keys 1–{bug.lines.length}
                </span>
                <span className="ml-auto flex gap-1.5">
                  <button
                    type="button"
                    disabled={hint}
                    onClick={() => setHint(true)}
                    className="chip hover:border-mint/60 hover:text-mint disabled:opacity-40"
                  >
                    {hint ? "hint used" : "hint"}
                  </button>
                  <button
                    type="button"
                    onClick={skip}
                    className="chip hover:border-claude/60 hover:text-claude"
                    title="Claude gets the point"
                  >
                    skip ⏭
                  </button>
                </span>
              </>
            ) : (
              <span>{phase === "ready" ? "the code unblurs when the race starts" : "on to the next one"}</span>
            )}
          </div>

          {/* While Claude has your cursor, clicks in your editor don't land. */}
          <AnimatePresence>
            {yank && (
              <motion.div
                className="absolute inset-0 z-20 bg-claude/10 ring-2 ring-inset ring-claude/70"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.08 }}
                onClick={() => setBubble(say(MOCK.blocked))}
                aria-hidden="true"
              />
            )}
          </AnimatePresence>
          {showYou && <YouCursor x={ptr.x} y={ptr.y} yank={yank} />}
        </Window>

        {/* Claude's window: Claude reads its own copy. Grab its cursor if you dare. */}
        <Window
          title="CLAUDE"
          tone="claude"
          stageRef={claudeRef}
          onPointerMove={onClaudeMove}
          status={
            held
              ? "held by you ✋"
              : shield
                ? "shield up 🛡️"
                : racing
                  ? `reading line ${Math.max(reading, 0) + 1}…`
                  : done
                    ? phase === "lost"
                      ? "found it first"
                      : "beaten"
                    : "waiting"
          }
        >
          <ol
            className={`overflow-x-auto p-4 font-mono text-[12.5px] leading-7 transition ${phase === "ready" ? "select-none blur-[3px]" : ""}`}
            aria-label="Claude's copy of the code"
          >
            {lines.map((line, i) => (
              <li
                key={i}
                data-cline={i}
                className={`flex w-max min-w-full items-center rounded px-2 transition-colors ${reading === i && racing ? "bg-claude/15" : ""} ${
                  reading > i && racing ? "opacity-60" : ""
                } ${lineState(i) === "found" ? "bg-amber/15" : ""} ${lineState(i) === "fixed" ? "bg-mint/15" : ""}`}
              >
                {codeLine(line, i)}
              </li>
            ))}
          </ol>
          <div className="mt-auto flex items-center gap-2 border-t border-line px-4 py-2.5 font-mono text-xs text-muted">
            <span data-park className="h-1 w-1" aria-hidden="true" />
            {racing ? (
              <div className="flex w-full flex-wrap items-center gap-3">
                <button
                  type="button"
                  onPointerDown={holdPress}
                  onPointerUp={holdRelease}
                  onPointerLeave={holdRelease}
                  onPointerCancel={holdRelease}
                  onContextMenu={(e) => e.preventDefault()}
                  disabled={power <= 60}
                  className={`touch-none select-none rounded-lg border px-3 py-1.5 font-semibold transition-colors disabled:opacity-40 ${
                    held
                      ? "border-claude bg-claude text-ink"
                      : "border-claude/60 bg-claude/10 text-claude hover:bg-claude/20"
                  }`}
                  title="Press and hold (or hold Space) to freeze Claude"
                >
                  ✋ {held ? "Holding Claude…" : "Hold Claude"} <kbd className="ml-1 !bg-transparent">Space</kbd>
                </button>
                <span
                  className="flex items-center gap-2"
                  aria-label={`Hold power ${Math.round((power / HOLD_POWER) * 100)}%`}
                >
                  <span className="h-1.5 w-20 overflow-hidden rounded-full bg-line">
                    <span
                      className="block h-full rounded-full bg-claude transition-[width] duration-100"
                      style={{ width: `${(power / HOLD_POWER) * 100}%` }}
                    />
                  </span>
                  {(power / 1000).toFixed(1)}s
                </span>
                {stolen > 0 && <span className="text-mint">stole {stolen.toFixed(1)}s</span>}
              </div>
            ) : (
              <span>
                {DIFFICULTY[difficulty].label} speed · {HOLD_POWER / 1000}s of hold power per round
              </span>
            )}
          </div>
          {cursor && (
            <AgentCursor
              {...cursor}
              held={held}
              shield={shield}
              bubble={bubble}
              clickKey={clickKey}
              onGrab={racing ? grab : undefined}
              onPoke={() => !racing && setBubble("Hi 👋 Press start. I'll go easy on you… maybe 😏")}
            />
          )}
        </Window>

        {phase === "ready" && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 rounded-2xl bg-ink/50 p-6 text-center">
            <p className="text-lg font-medium text-text">Six bugs. One race. You vs Claude.</p>
            <p className="max-w-md text-sm text-muted">
              Click the broken line in your editor before Claude finds it in its own. Grab Claude&apos;s cursor to stall
              it, but Claude fights back: it dodges, breaks free, and grabs <em>your</em> cursor too.
            </p>
            <button type="button" onClick={() => startRound(round)} className="btn-primary mt-1 !bg-claude">
              Start the race ▶
            </button>
          </div>
        )}
        {phase === "finished" && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 rounded-2xl bg-ink/85 p-6 text-center">
            <p className="text-2xl font-semibold text-text">
              {score.you > score.claude
                ? "You beat Claude! 🏆"
                : score.you === score.claude
                  ? "A draw 🤝"
                  : "Claude wins this time 😎"}
            </p>
            <p className="font-mono text-sm text-muted">
              you {score.you} · Claude {score.claude}
            </p>
            <button
              type="button"
              onClick={() => {
                setScore({ you: 0, claude: 0 });
                startRound(0, say(MOCK.next));
              }}
              className="btn-primary mt-1 !bg-claude"
            >
              Rematch ↻
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {done && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="card mt-4 flex flex-wrap items-center gap-4 p-4"
            data-result
          >
            <div className="min-w-0 flex-1">
              <p className={phase === "won" ? "text-mint" : "text-claude"}>
                {phase === "won" ? `You found it in ${time?.toFixed(1)}s` : "Claude found it first"}
                {phase === "won" && bestTime && (
                  <span className="ml-2 font-mono text-xs text-muted">best {bestTime.toFixed(1)}s</span>
                )}
                {stolen > 0 && (
                  <span className="ml-2 font-mono text-xs text-muted">
                    (Claude lost {stolen.toFixed(1)}s being dragged)
                  </span>
                )}
              </p>
              <p className="mt-1 text-sm text-muted">
                <span className="text-text">Line {bug.bug + 1}:</span> {bug.why}
              </p>
            </div>
            <button
              type="button"
              onClick={() => advance(say(MOCK.next))}
              className="btn-primary py-2 text-sm !bg-claude"
            >
              {(round + 1) % BUGS.length === 0 ? "See result" : "Next bug →"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
