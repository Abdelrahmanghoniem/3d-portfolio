import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import * as THREE from "three";
import { particleThemes, sceneSections } from "../../constants";
import { emit, EVENTS, scrollToSection, setTheme, toast } from "../../utils/events";
import PaperPlane from "./PaperPlane";
import { buildShapes } from "./shapes";

const SHAPES = sceneSections.length;
const CONTACT = SHAPES - 1;
const MAX_SHOCKS = 6; // overlapping shockwaves the shader can draw at once

// Where the particle form sits for each section: [x, y, scale, opacity].
const LAYOUT = {
  wide: [
    [3.2, 0.05, 0.72, 1],
    [3.3, 0.3, 0.7, 0.95],
    [3.7, 0, 0.75, 0.55],
    [3.4, 1.5, 0.55, 0.7],
    [3.5, 1.2, 0.6, 0.6],
    [3.25, 0.25, 0.72, 1],
  ],
  compact: [
    [0, 2.25, 0.5, 0.9],
    [0, 0.4, 0.55, 0.4],
    [0, 0, 0.6, 0.35],
    [0, 0, 0.6, 0.35],
    [0, 0, 0.6, 0.3],
    [0, 1.9, 0.45, 0.55],
  ],
};

// Quality levels, chosen automatically from measured frame times.
const QUALITY = [
  { particles: 0.45, dpr: 1, bloom: false },
  { particles: 0.75, dpr: 1, bloom: true },
  { particles: 1, dpr: 1.5, bloom: true },
];

// Clicks only reach the particles on empty background, never on content, text or controls.
const NOT_BACKGROUND =
  "a, button, input, textarea, select, label, summary, [role=dialog], [contenteditable], .card, aside, nav, footer, " +
  "p, h1, h2, h3, h4, li, dt, dd, span, code, pre, kbd, img, svg";
const isBackground = (el) => el instanceof Element && !el.closest(NOT_BACKGROUND);

const DOUBLE_CLICK_MS = 320;
const NOVA_COOLDOWN = 1.6; // seconds
const DRAG_THRESHOLD = 6;

// Pointer, clicks, drag and UI requests, shared with the render loop without re-rendering React.
const input = {
  ndc: new THREE.Vector2(10, 10),
  clicks: [], // NDC points (or "center") waiting to become shockwaves
  nova: false,
  spin: 0,
  spinVelocity: 0,
  tilt: 0,
  override: null, // shape index forced by the shape picker / terminal
  overrideFrom: null, // scroll section when the override was set
  theme: 0,
};

// Section tops are measured once and re-measured only when the layout changes, never per frame.
// The contact globe is anchored to a real element (#globe-anchor) so it scrolls with the layout.
const tops = { values: [], anchor: null, dirty: true };
function sectionTops() {
  if (tops.dirty) {
    tops.values = sceneSections.map(({ id }) => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top + window.scrollY : 0;
    });
    const anchor = document.getElementById("globe-anchor")?.getBoundingClientRect();
    tops.anchor =
      anchor && anchor.width > 0
        ? {
            cx: anchor.left + anchor.width / 2,
            cy: anchor.top + window.scrollY + anchor.height / 2,
            size: anchor.height,
          }
        : null;
    tops.dirty = false;
  }
  return tops.values;
}

// Contact placement in world units from the anchor element: [x, y, scale, opacity], or null when hidden (mobile).
function anchoredContact(halfW, halfH, out) {
  const a = tops.anchor;
  if (!a) return null;
  out[0] = (a.cx / window.innerWidth) * 2 * halfW - halfW;
  out[1] = halfH - ((a.cy - window.scrollY) / window.innerHeight) * 2 * halfH;
  // Fit the globe plus the plane's orbit (radius ≈ 2.9 units at scale 1) inside the anchor box.
  out[2] = Math.min(((a.size / 2 / window.innerHeight) * 2 * halfH) / 2.9, 0.85);
  out[3] = 1;
  return out;
}

// 0 at the hero, 1 at about, … with the morph happening as the next section reaches mid-screen.
function scrollProgress() {
  const mid = window.scrollY + window.innerHeight * 0.5;
  const t = sectionTops();
  let i = 0;
  while (i < t.length - 1 && mid >= t[i + 1]) i++;
  if (i === t.length - 1) return i;
  const frac = (mid - t[i]) / Math.max(t[i + 1] - t[i], 1);
  return i + THREE.MathUtils.smoothstep(frac, 0.55, 1);
}

function useWindowInput() {
  useEffect(() => {
    let drag = null;
    let lastClick = { time: 0 };
    let lastNova = -Infinity;
    let burst = [];

    const setNdc = (e) =>
      input.ndc.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));

    const onMove = (e) => {
      setNdc(e);
      if (!drag) return;
      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      if (!drag.moved && Math.abs(e.clientX - drag.startX) + Math.abs(e.clientY - drag.startY) > DRAG_THRESHOLD) {
        drag.moved = true;
        document.documentElement.classList.add("cursor-grabbing");
      }
      if (drag.moved) {
        input.spin += dx * 0.01;
        input.spinVelocity = dx * 0.01;
        input.tilt = THREE.MathUtils.clamp(input.tilt + dy * 0.006, -0.7, 0.7);
      }
    };

    const onDown = (e) => {
      // Left button / touch / pen only: right-clicks open the context menu, middle-click scrolls.
      if (e.button !== 0 || !isBackground(e.target)) return;
      drag = { startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY, moved: false };
    };

    const endDrag = () => {
      drag = null;
      document.documentElement.classList.remove("cursor-grabbing");
    };

    const onUp = (e) => {
      if (!drag) return;
      const moved = drag.moved;
      endDrag();
      if (moved) return;

      // Every click answers immediately with a shockwave, no waiting to see if a second click follows.
      const now = performance.now();
      const point = new THREE.Vector2(
        (e.clientX / window.innerWidth) * 2 - 1,
        -((e.clientY / window.innerHeight) * 2 - 1),
      );
      const isDouble =
        now - lastClick.time < DOUBLE_CLICK_MS && Math.hypot(e.clientX - lastClick.x, e.clientY - lastClick.y) < 40;
      lastClick = { time: now, x: e.clientX, y: e.clientY };

      if (isDouble && now - lastNova > NOVA_COOLDOWN * 1000) {
        // Second quick click upgrades to a supernova instead of a second ripple.
        lastNova = now;
        input.nova = true;
      } else {
        input.clicks.push(point);
      }

      // A storm of clicks gets its own little reward instead of a wall of noise.
      burst = burst.filter((t) => now - t < 1500);
      burst.push(now);
      if (burst.length >= 7) {
        burst = [];
        setTheme();
        toast("⚡ Click storm! New colours unlocked");
      }
    };

    // Background presses belong to the particles: no word selection on double-click,
    // no text highlighting while dragging to spin. Still let a focused field lose focus.
    const onMouseDown = (e) => {
      if (e.button !== 0 || !isBackground(e.target)) return;
      e.preventDefault();
      document.activeElement?.blur?.();
    };

    const onLeave = () => input.ndc.set(10, 10);
    const onShock = () => input.clicks.push("center");
    const onNova = () => (input.nova = true);
    const onMorph = (e) => {
      input.override = e.detail;
      input.overrideFrom = Math.round(scrollProgress());
    };
    const onTheme = (e) => {
      input.theme = e.detail ?? (input.theme + 1) % particleThemes.length;
    };
    const markDirty = () => (tops.dirty = true);
    const resize = new ResizeObserver(markDirty);
    resize.observe(document.body);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", endDrag, { passive: true });
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("resize", markDirty, { passive: true });
    window.addEventListener(EVENTS.shock, onShock);
    window.addEventListener(EVENTS.nova, onNova);
    window.addEventListener(EVENTS.morph, onMorph);
    window.addEventListener(EVENTS.theme, onTheme);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      resize.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("resize", markDirty);
      window.removeEventListener(EVENTS.shock, onShock);
      window.removeEventListener(EVENTS.nova, onNova);
      window.removeEventListener(EVENTS.morph, onMorph);
      window.removeEventListener(EVENTS.theme, onTheme);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);
}

const vertexShader = /* glsl */ `
  #define MAX_SHOCKS ${MAX_SHOCKS}
  uniform float uTime;
  uniform float uProgress;
  uniform float uIntro;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uMotion;
  uniform vec2 uMouse;
  uniform vec3 uShocks[MAX_SHOCKS]; // xy = origin, z = start time
  uniform float uNovaTime;
  uniform vec3 uCenter;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  attribute vec3 aShape0;
  attribute vec3 aShape1;
  attribute vec3 aShape2;
  attribute vec3 aShape3;
  attribute vec3 aShape4;
  attribute vec3 aShape5;
  attribute vec3 aScatter;
  attribute float aRandom;

  varying vec3 vColor;
  varying float vAlpha;

  float weight(float i) { return max(0.0, 1.0 - abs(uProgress - i)); }

  void main() {
    vec3 p = aShape0 * weight(0.0) + aShape1 * weight(1.0) + aShape2 * weight(2.0)
           + aShape3 * weight(3.0) + aShape4 * weight(4.0) + aShape5 * weight(5.0);

    // Mid-morph the particles burst outward a little, then settle into the next form.
    float between = sin(3.14159 * fract(uProgress));
    float t = mod(uTime, 6283.0); // keeps sin() precise however long the page stays open
    vec3 drift = vec3(
      sin(t * 0.7 + aRandom * 40.0 + p.y * 1.3),
      cos(t * 0.6 + aRandom * 31.0 + p.x * 1.1),
      sin(t * 0.5 + aRandom * 23.0 + p.z * 0.9)
    );
    p += drift * (0.035 * uMotion + between * (0.4 + aRandom * 1.1));

    float intro = 1.0 - pow(1.0 - uIntro, 3.0);
    p = mix(aScatter, p, clamp(intro * 1.15 - aRandom * 0.15, 0.0, 1.0));

    vec4 world = modelMatrix * vec4(p, 1.0);

    // Cursor pushes particles aside and lights them up.
    vec2 toMouse = world.xy - uMouse;
    float near = smoothstep(1.5, 0.0, length(toMouse));
    world.xy += normalize(toMouse + 1e-4) * near * 0.65;
    world.z += near * 0.4;

    // Shockwaves: expanding rings, several can overlap.
    float ring = 0.0;
    for (int i = 0; i < MAX_SHOCKS; i++) {
      float age = uTime - uShocks[i].z;
      if (age > 0.0 && age < 3.0) {
        vec2 fromShock = world.xy - uShocks[i].xy;
        float d = length(fromShock);
        float r = exp(-pow((d - age * 5.5) * 1.4, 2.0)) * exp(-age * 1.3);
        world.xy += normalize(fromShock + 1e-4) * r * 1.1;
        world.z += r * (aRandom - 0.5) * 2.0;
        ring += r;
      }
    }
    ring = min(ring, 1.5);

    // Supernova: the whole form explodes, swirls and pulls itself back together.
    float novaAge = uTime - uNovaTime;
    float nova = 0.0;
    if (novaAge > 0.0 && novaAge < 2.4) {
      nova = sin(clamp(novaAge / 2.4, 0.0, 1.0) * 3.14159);
      vec3 out3 = world.xyz - uCenter;
      float swirl = nova * (1.5 + aRandom * 2.0);
      float c = cos(swirl);
      float s = sin(swirl);
      out3.xy = mat2(c, -s, s, c) * out3.xy;
      world.xyz = uCenter + out3 + normalize(out3 + 1e-4) * nova * (1.5 + aRandom * 4.5);
    }

    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.55 + aRandom * 0.9) * (1.0 + near * 0.8 + ring * 1.2 + nova) * uPixelRatio / -mv.z;

    vColor = mix(uColorA, uColorB, smoothstep(0.25, 0.85, aRandom));
    if (aRandom > 0.965) vColor = uColorC;
    vColor += (near * 0.6 + ring) * vec3(0.6, 0.9, 0.85);
    vColor = mix(vColor, uColorC * 1.3, nova * 0.6);
    vAlpha = 0.45 + aRandom * 0.55;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float glow = pow(1.0 - d * 2.0, 1.7);
    gl_FragColor = vec4(vColor, glow * vAlpha * uOpacity);
  }
`;

// Live scene facts shared with the paper plane.
function createWorld() {
  return {
    time: 0,
    center: new THREE.Vector3(),
    scale: 1,
    contact: 0,
    pointer: new THREE.Vector2(100, 100),
    shocks: [],
    novaTime: -10,
    colorA: new THREE.Color(),
  };
}

function Particles({ count, compact, reducedMotion, fraction, world }) {
  const group = useRef();
  const { viewport, gl } = useThree();
  const layout = compact ? LAYOUT.compact : LAYOUT.wide;
  const state = useRef({
    shape: 0,
    place: 0,
    intro: reducedMotion ? 1 : 0,
    reported: { shape: -1, theme: -1 },
    shockId: 0,
  });
  const palettes = useMemo(() => particleThemes.map((t) => t.colors.map((c) => new THREE.Color(c))), []);
  const placement = useMemo(() => [0, 0, 0, 0], []);
  const anchorRow = useMemo(() => [0, 0, 0, 0], []);

  const geometry = useMemo(() => {
    const { shapes, scatter, random } = buildShapes(count);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(shapes[0], 3));
    shapes.forEach((s, i) => g.setAttribute(`aShape${i}`, new THREE.BufferAttribute(s, 3)));
    g.setAttribute("aScatter", new THREE.BufferAttribute(scatter, 3));
    g.setAttribute("aRandom", new THREE.BufferAttribute(random, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20);
    return g;
  }, [count]);

  // Slower machines draw fewer particles; the shapes stay the same, just sparser.
  useEffect(() => {
    geometry.setDrawRange(0, Math.floor(count * fraction));
  }, [geometry, count, fraction]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uIntro: { value: 0 },
      uSize: { value: compact ? 32 : 26 },
      uPixelRatio: { value: 1 },
      uMotion: { value: reducedMotion ? 0.2 : 1 },
      uMouse: { value: new THREE.Vector2(100, 100) },
      uShocks: { value: Array.from({ length: MAX_SHOCKS }, () => new THREE.Vector3(0, 0, -10)) },
      uNovaTime: { value: -10 },
      uCenter: { value: new THREE.Vector3() },
      uOpacity: { value: 1 },
      uColorA: { value: palettes[input.theme][0].clone() },
      uColorB: { value: palettes[input.theme][1].clone() },
      uColorC: { value: palettes[input.theme][2].clone() },
    }),
    [compact, reducedMotion, palettes],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock }, delta) => {
    const s = state.current;
    const t = clock.getElapsedTime();
    const u = uniforms;
    const g = group.current;
    u.uTime.value = t;
    u.uPixelRatio.value = gl.getPixelRatio();

    s.intro = Math.min(1, s.intro + delta / 2.4);
    u.uIntro.value = s.intro;

    // Placement follows the scroll; the shape follows the scroll unless a picker forced one.
    const scroll = scrollProgress();
    if (input.override !== null && Math.round(scroll) !== input.overrideFrom) input.override = null;
    s.place = THREE.MathUtils.damp(s.place, scroll, 5, delta);
    s.shape = THREE.MathUtils.damp(s.shape, input.override ?? scroll, input.override !== null ? 3 : 5, delta);
    u.uProgress.value = Math.min(Math.max(s.shape, 0), SHAPES - 1);

    const i = Math.min(Math.floor(s.place), SHAPES - 1);
    const j = Math.min(i + 1, SHAPES - 1);
    const f = s.place - i;
    const halfW = viewport.width / 2;
    const halfH = viewport.height / 2;
    const anchored = anchoredContact(halfW, halfH, anchorRow);
    const row = (index) => (index === CONTACT && anchored ? anchored : layout[index]);
    const from = row(i);
    const to = row(j);
    for (let k = 0; k < 4; k++) placement[k] = THREE.MathUtils.lerp(from[k], to[k], f);
    g.position.set(placement[0], placement[1], 0);
    g.scale.setScalar(placement[2]);
    u.uOpacity.value = placement[3];
    u.uCenter.value.copy(g.position);

    // Drag spin/tilt with inertia, plus a gentle sway and a lean toward the pointer.
    input.spinVelocity *= Math.pow(0.04, delta);
    input.spin += input.spinVelocity * delta * 20;
    input.tilt = THREE.MathUtils.damp(input.tilt, 0, 1.2, delta);
    const pointerX = input.ndc.x > 5 ? 0 : input.ndc.x;
    const pointerY = input.ndc.y > 5 ? 0 : input.ndc.y;
    const sway = reducedMotion ? 0 : Math.sin(t * 0.25) * 0.45;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, input.spin + sway + pointerX * 0.35, 4, delta);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, input.tilt - pointerY * 0.2 + 0.08, 4, delta);

    // Smoothly blend toward the chosen colour theme.
    const palette = palettes[input.theme];
    const blend = 1 - Math.pow(0.02, delta);
    u.uColorA.value.lerp(palette[0], blend);
    u.uColorB.value.lerp(palette[1], blend);
    u.uColorC.value.lerp(palette[2], blend);

    // Pointer and clicks in world units on the z = 0 plane.
    if (input.ndc.x > 5) u.uMouse.value.set(100, 100);
    else u.uMouse.value.set(input.ndc.x * halfW, input.ndc.y * halfH);

    while (input.clicks.length) {
      const click = input.clicks.shift();
      const x = click === "center" ? g.position.x : click.x * halfW;
      const y = click === "center" ? g.position.y : click.y * halfH;
      const slot = u.uShocks.value[s.shockId % MAX_SHOCKS];
      slot.set(x, y, t);
      // Only real clicks can score a "direct hit" on the paper plane; UI-triggered shocks never steal the scroll.
      world.shocks[s.shockId % MAX_SHOCKS] = { id: s.shockId, x, y, t, user: click !== "center" };
      s.shockId++;
    }
    if (input.nova) {
      u.uNovaTime.value = t;
      world.novaTime = t;
      input.nova = false;
    }

    // Share what the paper plane needs.
    world.time = t;
    world.center.copy(g.position);
    world.scale = placement[2];
    world.contact = THREE.MathUtils.clamp(s.place - (CONTACT - 1), 0, 1);
    world.pointer.copy(u.uMouse.value);
    world.colorA.copy(u.uColorA.value);

    // Tell the UI (HUD, shape picker) which shape and theme are showing.
    const shown = Math.round(u.uProgress.value);
    if (shown !== s.reported.shape || input.theme !== s.reported.theme) {
      s.reported = { shape: shown, theme: input.theme };
      emit(EVENTS.sceneState, { shape: shown, theme: input.theme, forced: input.override !== null });
    }
  });

  return (
    <group ref={group}>
      <points geometry={geometry}>
        <shaderMaterial
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

// Watches real frame times and steps quality down if the machine is struggling,
// so the page stays smooth on integrated graphics and over long sessions.
function QualityGovernor({ level, onChange }) {
  const samples = useRef({ total: 0, frames: 0, warmup: 2.5 });
  useFrame((_, delta) => {
    const s = samples.current;
    if (delta > 0.25) return; // tab was hidden or the page was busy loading: not representative
    if (s.warmup > 0) {
      s.warmup -= delta;
      return;
    }
    s.total += delta;
    s.frames += 1;
    if (s.frames < 120) return;
    const avg = s.total / s.frames;
    s.total = 0;
    s.frames = 0;
    if (avg > 1 / 42 && level > 0) {
      onChange(level - 1);
      s.warmup = 1.5;
    }
  });
  return null;
}

function PlaneLights() {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
    </>
  );
}

export default function ParticleScene({ reducedMotion, compact }) {
  useWindowInput();
  const count = compact ? 3500 : 6000;
  const [level, setLevel] = useState(compact ? 1 : 2);
  const quality = QUALITY[level];
  const world = useMemo(createWorld, []);

  const onDirectHit = useCallback(() => {
    toast("✉ Direct hit! Let's write that message");
    scrollToSection("contact");
    setTimeout(() => document.querySelector('#contact input[name="name"]')?.focus({ preventScroll: true }), 500);
  }, []);

  return (
    <Canvas
      style={{ position: "fixed", inset: 0, zIndex: -10, pointerEvents: "none" }}
      camera={{ position: [0, 0, 8], fov: 45 }}
      dpr={quality.dpr === 1 ? 1 : [1, quality.dpr]}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance", stencil: false }}
      aria-hidden="true"
    >
      <QualityGovernor level={level} onChange={setLevel} />
      <PlaneLights />
      <Particles
        count={count}
        compact={compact}
        reducedMotion={reducedMotion}
        fraction={quality.particles}
        world={world}
      />
      <PaperPlane world={world} onDirectHit={onDirectHit} />
      {quality.bloom && !compact && (
        <EffectComposer multisampling={0}>
          <Bloom
            intensity={0.85}
            luminanceThreshold={0.18}
            luminanceSmoothing={0.4}
            mipmapBlur
            resolutionScale={0.5}
            levels={6}
          />
        </EffectComposer>
      )}
    </Canvas>
  );
}
