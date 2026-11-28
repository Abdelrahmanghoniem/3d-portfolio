import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useFocus } from "../context";
import { EVENTS } from "../utils/events";
import { skillKey } from "../utils/skills";

// Pulls its child toward the cursor a little, like a magnet.
export function Magnetic({ children, strength = 0.3 }) {
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 250, damping: 18 });
  const y = useSpring(useMotionValue(0), { stiffness: 250, damping: 18 });

  const onMove = (e) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div style={{ x, y }} onPointerMove={onMove} onPointerLeave={reset} className="inline-block">
      {children}
    </motion.div>
  );
}

// Card that tilts toward the cursor in 3D.
export function TiltCard({ children, className = "", max = 7, ...rest }) {
  const reduce = useReducedMotion();
  const rx = useSpring(0, { stiffness: 200, damping: 20 });
  const ry = useSpring(0, { stiffness: 200, damping: 20 });

  const onMove = (e) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * max * 2);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * max * 2);
  };
  const reset = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onPointerMove={onMove}
      onPointerLeave={reset}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

// A technology chip you can click to highlight everywhere it's used.
export function SkillChip({ name, count }) {
  const { focus, setFocus } = useFocus();
  const active = focus && skillKey(focus) === skillKey(name);
  return (
    <button
      type="button"
      onClick={() => setFocus(active ? null : name)}
      aria-pressed={active}
      className={`chip transition-colors hover:border-mint/60 hover:text-mint ${
        active ? "!border-mint !bg-mint/15 !text-mint" : ""
      }`}
    >
      {name}
      {count > 0 && <span className="ml-1.5 text-muted">{count}</span>}
    </button>
  );
}

export function Toaster() {
  const [message, setMessage] = useState(null);
  const timer = useRef();

  useEffect(() => {
    const onToast = (e) => {
      setMessage(e.detail);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setMessage(null), 2200);
    };
    window.addEventListener(EVENTS.toast, onToast);
    return () => {
      window.removeEventListener(EVENTS.toast, onToast);
      clearTimeout(timer.current);
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
    >
      <AnimatePresence>
        {message && (
          <motion.p
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            className="rounded-lg border border-mint/40 bg-ink/95 px-4 py-2 font-mono text-sm text-mint shadow-lg"
          >
            {message}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
