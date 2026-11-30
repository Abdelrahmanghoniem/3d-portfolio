import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useMediaQuery, useReducedMotion } from "../../hooks";
import { EVENTS, toast } from "../../utils/events";
import Spark from "./Spark";

const PLAYED = "claude-intro-played";
const CLAUDE = "#d97757";
const INK = "#06080c";
// The intro runs at least this long, and leaves once the 3D scene has drawn its first frame
// (or after MAX_MS, so a slow or missing scene never keeps the crew on screen).
const MIN_MS = 2600;
const MAX_MS = 6000;
// After this long with no input the crew "raids" the page until the visitor comes back.
const IDLE_MS = 60_000;
const ACTIVITY = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"];

// What the crew works on: anything a visitor can see and that looks "built".
const TARGETS =
  "main h1, main h2, main h3, main p, main .btn-primary, main .btn-ghost, main .chip, main .card, main input, main textarea";

// Each task pairs a tag (shown while working) with the gesture drawn on the element.
const TASKS = [
  { tag: "aligning", act: "measure" },
  { tag: "spacing", act: "measure" },
  { tag: "styling", act: "select" },
  { tag: "refactoring", act: "select" },
  { tag: "reviewing", act: "select" },
  { tag: "wiring API", act: "click" },
  { tag: "testing", act: "click" },
  { tag: "shipping", act: "click" },
  { tag: "writing copy", act: "type" },
  { tag: "fixing a11y", act: "type" },
];

// A system-style arrow with its tip at (0, 0).
const ARROW = "M0 0 L0 15 L4 11.5 L6.8 17.5 L9.2 16.4 L6.5 10.6 L11.5 10.6 Z";

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const ease = (x) => 1 - Math.pow(1 - x, 3);

function firstVisit() {
  try {
    return sessionStorage.getItem(PLAYED) !== "1";
  } catch {
    return true;
  }
}

// A crew of Claude cursors drawn on one click-through 2D canvas. Two appearances:
// - intro: builds the first screen while the page and 3D scene load, then flies off (once per visit;
//   Ctrl+K and the terminal's `swarm` command replay it);
// - raid: after a minute of no input it takes over the page with a message, and leaves the moment
//   the visitor moves, clicks, types, scrolls or presses OK.
export default function ClaudeSwarm() {
  const reduce = useReducedMotion();
  const compact = useMediaQuery("(max-width: 767px)");
  const [run, setRun] = useState(() => (firstVisit() ? { n: 1, mode: "intro" } : null));
  const [raidNote, setRaidNote] = useState(false);
  const leaveNow = useRef(false);
  const canvasRef = useRef(null);

  useEffect(() => {
    const onReplay = () => {
      setRun((r) => ({ n: (r?.n ?? 0) + 1, mode: "intro" }));
      toast("Watch the Claude crew build the page");
    };
    window.addEventListener(EVENTS.swarm, onReplay);
    return () => window.removeEventListener(EVENTS.swarm, onReplay);
  }, []);

  const active = run !== null && !reduce;
  const mode = run?.mode;
  const count = compact ? 8 : 22;

  // Idle watcher: only while the crew is away; any input restarts the minute.
  useEffect(() => {
    if (active || reduce) return;
    let timer = 0;
    let lastReset = 0;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (document.hidden) return arm();
        setRun((r) => ({ n: (r?.n ?? 0) + 1, mode: "raid" }));
      }, IDLE_MS);
    };
    const onActivity = () => {
      const now = performance.now();
      if (now - lastReset < 500) return; // pointermove fires constantly; re-arming twice a second is plenty
      lastReset = now;
      arm();
    };
    arm();
    for (const type of ACTIVITY) window.addEventListener(type, onActivity, { passive: true });
    return () => {
      clearTimeout(timer);
      for (const type of ACTIVITY) window.removeEventListener(type, onActivity);
    };
  }, [active, reduce]);

  const dismiss = () => {
    leaveNow.current = true;
    setRaidNote(false);
  };

  useEffect(() => {
    if (!active) return;
    leaveNow.current = false;
    if (mode === "intro") {
      try {
        sessionStorage.setItem(PLAYED, "1");
      } catch {
        /* storage unavailable: the intro may play again on reload */
      }
    }

    // In a raid, the message lands once the crew is at work, and any input sends them home.
    const timers = [];
    const onReturn = () => {
      leaveNow.current = true;
      setRaidNote(false);
    };
    if (mode === "raid") {
      timers.push(setTimeout(() => setRaidNote(true), 1200));
      // A short grace period so the raid isn't cancelled by input already in flight.
      timers.push(
        setTimeout(() => {
          for (const type of ACTIVITY) window.addEventListener(type, onReturn, { passive: true });
        }, 400),
      );
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const arrow = new Path2D(ARROW);
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // The 3D scene reports its state on its first rendered frame: that is "loaded".
    let ready = false;
    const onReady = () => (ready = true);
    window.addEventListener(EVENTS.sceneState, onReady, { once: true });

    // Visible elements, re-read a few times a second rather than every frame (layout reads are costly).
    let targets = [];
    let lastScan = -1;
    const scan = (now) => {
      lastScan = now;
      targets = [];
      for (const el of document.querySelectorAll(TARGETS)) {
        const r = el.getBoundingClientRect();
        // Skip anything under the fixed header (its guides would be clipped) or off screen.
        if (r.width < 12 || r.height < 8 || r.top < 84 || r.top > h - 20 || r.right < 0 || r.left > w) continue;
        targets.push({ el, x: r.left, y: r.top, w: Math.min(r.width, w - r.left - 8), h: r.height });
      }
    };

    const claimed = new Set();
    const newJob = (a) => {
      if (!targets.length) return null;
      let t = pick(targets);
      for (let tries = 0; tries < 6 && claimed.has(t.el); tries++) t = pick(targets);
      claimed.add(t.el);
      return {
        el: t.el,
        rect: { ...t },
        task: pick(TASKS),
        // Where on the element the cursor lands.
        px: t.x + t.w * (0.15 + Math.random() * 0.7),
        py: t.y + t.h * (0.3 + Math.random() * 0.5),
        work: 0.8 + Math.random() * 1.1,
        speed: 320 + Math.random() * 280 + (a.fast ? 220 : 0),
      };
    };

    const crew = Array.from({ length: count }, () => {
      const edge = Math.floor(Math.random() * 4);
      return {
        x: edge === 0 ? -20 : edge === 1 ? w + 20 : Math.random() * w,
        y: edge === 2 ? -20 : edge === 3 ? h + 20 : Math.random() * h,
        fast: Math.random() < 0.3,
        size: 0.85 + Math.random() * 0.3,
        phase: "travel",
        t: 0,
        sx: 0,
        sy: 0,
        job: null,
        exit: null,
        delay: Math.random() * 0.9, // stagger arrivals
      };
    });

    // Keep the crew attached to the content when the page scrolls.
    let scrollY = window.scrollY;
    const shift = (dy) => {
      for (const a of crew) {
        a.y -= dy;
        a.sy -= dy;
        if (a.job) {
          a.job.py -= dy;
          a.job.rect.y -= dy;
        }
      }
      for (const t of targets) t.y -= dy;
    };

    // Time to go: every cursor heads for its nearest screen edge.
    let leaving = false;
    let leftAt = 0;
    const beginExit = (now) => {
      leaving = true;
      leftAt = now;
      claimed.clear();
      for (const a of crew) {
        const toLeft = a.x;
        const toRight = w - a.x;
        const toTop = a.y;
        const toBottom = h - a.y;
        const min = Math.min(toLeft, toRight, toTop, toBottom);
        a.exit =
          min === toLeft
            ? { x: -40, y: a.y - 40 }
            : min === toRight
              ? { x: w + 40, y: a.y - 40 }
              : min === toTop
                ? { x: a.x, y: -40 }
                : { x: a.x, y: h + 40 };
        a.phase = "exit";
        a.job = null;
        a.sx = a.x;
        a.sy = a.y;
        a.t = -Math.random() * 0.25;
        a.delay = 0;
      }
    };

    const drawArrow = (a) => {
      ctx.save();
      ctx.globalAlpha = 0.95;
      ctx.translate(a.x, a.y);
      ctx.scale(a.size, a.size);
      ctx.fillStyle = CLAUDE;
      ctx.fill(arrow);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = INK;
      ctx.stroke(arrow);
      ctx.restore();
    };

    const drawTag = (a, text) => {
      ctx.font = '600 10px "Space Grotesk", system-ui, sans-serif';
      const tw = ctx.measureText(text).width + 10;
      const x = a.x + 12;
      const y = a.y + 14;
      ctx.fillStyle = CLAUDE;
      ctx.beginPath();
      ctx.roundRect(x, y, tw, 15, 4);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.fillText(text, x + 5, y + 11);
    };

    const drawWork = (a, k) => {
      const { rect: r, task } = a.job;
      ctx.strokeStyle = CLAUDE;
      ctx.fillStyle = CLAUDE;
      if (task.act === "select") {
        // A selection box dragged out from the corner, with handles once it's drawn.
        const p = ease(Math.min(1, k * 2.2));
        ctx.globalAlpha = 0.8 * (1 - Math.max(0, (k - 0.85) / 0.15));
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1;
        ctx.strokeRect(r.x - 4, r.y - 4, (r.w + 8) * p, (r.h + 8) * p);
        ctx.setLineDash([]);
        if (p >= 1) {
          for (const [hx, hy] of [
            [r.x - 4, r.y - 4],
            [r.x + r.w + 4, r.y - 4],
            [r.x - 4, r.y + r.h + 4],
            [r.x + r.w + 4, r.y + r.h + 4],
          ]) {
            ctx.fillRect(hx - 2.5, hy - 2.5, 5, 5);
          }
        }
      } else if (task.act === "measure") {
        // Red-line spacing guides above the element, like a design tool.
        ctx.globalAlpha = 0.75 * Math.min(1, k * 4) * (1 - Math.max(0, (k - 0.85) / 0.15));
        ctx.lineWidth = 1;
        const y = r.y - 10;
        ctx.beginPath();
        ctx.moveTo(r.x, y);
        ctx.lineTo(r.x + r.w * ease(Math.min(1, k * 2)), y);
        ctx.moveTo(r.x, y - 4);
        ctx.lineTo(r.x, y + 4);
        if (k > 0.5) {
          ctx.moveTo(r.x + r.w, y - 4);
          ctx.lineTo(r.x + r.w, y + 4);
        }
        ctx.stroke();
        if (k > 0.5) {
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillText(`${Math.round(r.w)}`, r.x + r.w / 2 - 10, y - 4);
        }
      } else if (task.act === "click") {
        // Two click ripples.
        for (const start of [0.15, 0.55]) {
          const q = (k - start) / 0.35;
          if (q <= 0 || q >= 1) continue;
          ctx.globalAlpha = 0.7 * (1 - q);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(a.job.px, a.job.py, 4 + q * 22, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (task.act === "type") {
        // A blinking caret beside the cursor.
        ctx.globalAlpha = Math.sin(k * 30) > 0 ? 0.9 : 0;
        ctx.fillRect(a.job.px - 6, a.job.py - 8, 2, 16);
      }
      ctx.globalAlpha = 1;
    };

    let raf = 0;
    const startedAt = performance.now();
    let prev = startedAt;
    const frame = (now) => {
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      const elapsed = now - startedAt;

      const done = mode === "raid" ? leaveNow.current : elapsed > MIN_MS && (ready || elapsed > MAX_MS);
      if (!leaving && done) beginExit(now);
      if (leaving && now - leftAt > 1300) {
        ctx.clearRect(0, 0, w, h);
        setRun(null);
        return;
      }

      const y = window.scrollY;
      if (y !== scrollY) {
        shift(y - scrollY);
        scrollY = y;
      }
      if (!leaving && now - lastScan > 400) scan(now);

      ctx.clearRect(0, 0, w, h);
      for (const a of crew) {
        if (a.phase === "exit") {
          a.t += dt * 1.4;
          const p = ease(Math.max(0, Math.min(1, a.t)));
          a.x = a.sx + (a.exit.x - a.sx) * p;
          a.y = a.sy + (a.exit.y - a.sy) * p;
          if (p < 1) drawArrow(a);
          continue;
        }
        if (a.delay > 0) {
          a.delay -= dt;
          continue;
        }
        if (!a.job) {
          a.job = newJob(a);
          if (!a.job) continue;
          a.phase = "travel";
          a.t = 0;
          a.sx = a.x;
          a.sy = a.y;
        }
        const job = a.job;

        if (a.phase === "travel") {
          // Eased glide along a slight arc to the landing point.
          const dist = Math.hypot(job.px - a.sx, job.py - a.sy) || 1;
          a.t += (dt * job.speed) / dist;
          const p = ease(Math.min(1, a.t));
          const bend = Math.sin(p * Math.PI) * Math.min(60, dist * 0.15);
          const nx = -(job.py - a.sy) / dist;
          const ny = (job.px - a.sx) / dist;
          a.x = a.sx + (job.px - a.sx) * p + nx * bend;
          a.y = a.sy + (job.py - a.sy) * p + ny * bend;
          if (a.t >= 1) {
            a.phase = "work";
            a.t = 0;
          }
        } else {
          a.t += dt / job.work;
          // Small hand jitter while working.
          a.x = job.px + Math.sin(now / 180 + a.size * 9) * 1.5;
          a.y = job.py + Math.cos(now / 210 + a.size * 7) * 1.5;
          drawWork(a, Math.min(1, a.t));
          if (a.t >= 1) {
            claimed.delete(job.el);
            a.job = null;
          }
        }

        // Cursors scrolled out of view pick a new job on screen.
        if (a.y < -60 || a.y > h + 60) {
          if (a.job) claimed.delete(a.job.el);
          a.job = null;
        }

        drawArrow(a);
        if (a.phase === "work" && a.job) drawTag(a, a.job.task.tag);
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      for (const type of ACTIVITY) window.removeEventListener(type, onReturn);
      window.removeEventListener("resize", resize);
      window.removeEventListener(EVENTS.sceneState, onReady);
    };
  }, [active, run?.n, mode, count]);

  if (!active) return null;
  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 h-full w-full" />
      <AnimatePresence>
        {raidNote && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
          >
            <div className="flex max-w-md items-center gap-3 rounded-xl border border-claude/50 bg-surface py-3 pl-4 pr-3 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.7)]">
              <Spark size={20} className="shrink-0" />
              <p className="text-sm leading-snug text-text">
                <span className="font-semibold text-claude">Website raided successfully.</span> We kept building
                while you were away.
              </p>
              <button
                type="button"
                onClick={dismiss}
                className="min-h-[36px] shrink-0 rounded-lg bg-claude px-4 text-sm font-semibold text-ink transition-[filter,transform] hover:brightness-110 active:scale-[0.97]"
              >
                OK
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
