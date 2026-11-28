import { useEffect, useRef, useState } from "react";
import { claude, particleThemes } from "../constants";
import { EVENTS, setTheme, toast } from "../utils/events";

const CLAUDE_THEME = particleThemes.findIndex((t) => t.name === claude.theme);

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e) => setMatches(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");

// What the particle scene is showing right now: { shape, theme, forced }.
export function useSceneState() {
  const [scene, setScene] = useState({ shape: 0, theme: 0, forced: false });
  useEffect(() => {
    const onState = (e) => setScene(e.detail);
    window.addEventListener("particles:state", onState);
    return () => window.removeEventListener("particles:state", onState);
  }, []);
  return scene;
}

export function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

// Which section is currently in view, for the nav highlight.
export function useActiveSection(ids) {
  const [active, setActive] = useState("");
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => entry.isIntersecting && setActive(entry.target.id));
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

// Claude mode = the particles wear the Claude theme. Derived from the scene, so picking any other theme turns it off.
export function useClaudeMode() {
  return useSceneState().theme === CLAUDE_THEME;
}

// Listens for "toggle Claude mode" from the badge, terminal or command menu.
export function useClaudeToggle() {
  const on = useClaudeMode();
  const latest = useRef(on);
  latest.current = on;
  useEffect(() => {
    const onToggle = (e) => {
      const next = typeof e.detail === "boolean" ? e.detail : !latest.current;
      setTheme(next ? CLAUDE_THEME : 0);
      toast(next ? "✳ Claude mode on" : "Claude mode off");
    };
    window.addEventListener(EVENTS.claude, onToggle);
    return () => window.removeEventListener(EVENTS.claude, onToggle);
  }, []);
}
