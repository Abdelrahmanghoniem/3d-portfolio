import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { SpeedInsights } from "@vercel/speed-insights/react";
import About from "./components/About";
import CanvasBoundary from "./components/CanvasBoundary";
import CommandPalette from "./components/CommandPalette";
import ClaudeSection from "./components/claude/ClaudeSection";
import ClaudeSwarm from "./components/claude/ClaudeSwarm";
import Contact from "./components/Contact";
import Experience from "./components/Experience";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import Navbar from "./components/Navbar";
import Projects from "./components/Projects";
import SceneHud from "./components/SceneHud";
import Skills from "./components/Skills";
import { Toaster } from "./components/ui";
import { FocusContext } from "./context";
import { hasWebGL, useClaudeToggle, useMediaQuery, useReducedMotion } from "./hooks";
import { EVENTS, setTheme, supernova, toast } from "./utils/events";
import { isTyping } from "./utils/platform";

const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];

// ↑ ↑ ↓ ↓ ← → ← → B A: a small reward for curious visitors.
function useKonami() {
  useEffect(() => {
    let progress = 0;
    const onKey = (e) => {
      if (isTyping(document.activeElement)) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      progress = key === KONAMI[progress] ? progress + 1 : key === KONAMI[0] ? 1 : 0;
      if (progress < KONAMI.length) return;
      progress = 0;
      toast("🎮 Secret unlocked: party mode");
      supernova();
      [0, 1, 2, 3, 0].forEach((theme, i) => setTimeout(() => setTheme(theme), 400 + i * 600));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

// three.js is the heaviest dependency, so it loads after the page content.
const ParticleScene = lazy(() => import("./components/canvas/ParticleScene"));

function readEffects() {
  try {
    return localStorage.getItem("effects") !== "off";
  } catch {
    return true;
  }
}

// Visitors can pause the 3D; remember their choice on this device.
function useEffectsToggle() {
  const [effects, setEffects] = useState(readEffects);
  useEffect(() => {
    const onToggle = () =>
      setEffects((on) => {
        try {
          localStorage.setItem("effects", on ? "off" : "on");
        } catch {
          /* storage unavailable: keep the choice for this visit only */
        }
        toast(on ? "3D paused" : "3D resumed");
        return !on;
      });
    window.addEventListener(EVENTS.effects, onToggle);
    return () => window.removeEventListener(EVENTS.effects, onToggle);
  }, []);
  return effects;
}

// Feeds the cursor position to any `.spot` card so its glow follows the pointer.
function useSpotlight() {
  useEffect(() => {
    const onMove = (e) => {
      const el = e.target.closest?.(".spot");
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30 });
  return (
    <motion.div
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-40 h-0.5 origin-left bg-gradient-to-r from-mint to-indigo"
      aria-hidden="true"
    />
  );
}

export default function App() {
  const webgl = useMemo(hasWebGL, []);
  const reducedMotion = useReducedMotion();
  const compact = useMediaQuery("(max-width: 1023px)");
  // The 3D particle background is dropped on phones: it fights touch scrolling, drains battery,
  // and there's no room to show the pause control that desktop/tablet get via SceneHud.
  const isMobile = useMediaQuery("(max-width: 767px)");
  const effects = useEffectsToggle();
  const [focus, setFocus] = useState(null);
  const focusValue = useMemo(() => ({ focus, setFocus }), [focus]);
  useSpotlight();
  useKonami();
  useClaudeToggle();

  return (
    <FocusContext.Provider value={focusValue}>
      <a
        href="#about"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-mint focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <ScrollProgress />
      <div className="backdrop" aria-hidden="true" />
      {webgl && effects && !isMobile && (
        <CanvasBoundary>
          <Suspense fallback={null}>
            <ParticleScene reducedMotion={reducedMotion} compact={compact} />
          </Suspense>
        </CanvasBoundary>
      )}
      <Navbar />
      <ClaudeSwarm />
      <main>
        <Hero />
        <About />
        <Experience />
        <Skills />
        <Projects />
        <ClaudeSection />
        <Contact />
      </main>
      <Footer />
      {webgl && !isMobile && <SceneHud effects={effects} />}
      <CommandPalette />
      <Toaster />
      <SpeedInsights />
    </FocusContext.Provider>
  );
}
