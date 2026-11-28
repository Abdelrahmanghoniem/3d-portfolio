import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { links, projects } from "../constants";
import { useFocus } from "../context";
import { reveal } from "../utils/motion";
import { EVENTS } from "../utils/events";
import { usageOf, uses } from "../utils/skills";
import Section from "./Section";
import { SkillChip, TiltCard } from "./ui";

// Lightweight generated artwork for projects that have no public screenshot.
function Visual({ kind }) {
  if (kind === "grid") {
    return (
      <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
        {Array.from({ length: 6 }, (_, r) =>
          Array.from({ length: 10 }, (_, c) => (
            <rect
              key={`${r}-${c}`}
              x={20 + c * 29}
              y={18 + r * 25}
              width="22"
              height="18"
              rx="3"
              fill={(r * 7 + c * 3) % 9 === 0 ? "#5eead4" : (r + c) % 5 === 0 ? "#818cf8" : "#1d2530"}
              opacity={(r * 7 + c * 3) % 9 === 0 ? 0.9 : 0.7}
            />
          )),
        )}
      </svg>
    );
  }
  if (kind === "nodes") {
    const nodes = [
      [160, 90],
      [70, 45],
      [70, 135],
      [250, 45],
      [250, 135],
      [115, 90],
      [205, 90],
    ];
    return (
      <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
        {nodes.slice(1).map(([x, y]) => (
          <line key={`${x}-${y}`} x1="160" y1="90" x2={x} y2={y} stroke="#818cf8" strokeOpacity="0.45" />
        ))}
        {nodes.map(([x, y], i) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r={i === 0 ? 14 : 7}
            fill={i === 0 ? "#5eead4" : "#121821"}
            stroke={i === 0 ? "none" : "#818cf8"}
          />
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          d={`M0 ${60 + i * 14} C 80 ${30 + i * 14}, 160 ${110 + i * 10}, 320 ${50 + i * 16}`}
          fill="none"
          stroke={i % 3 === 0 ? "#5eead4" : "#818cf8"}
          strokeOpacity={0.25 + i * 0.08}
        />
      ))}
      <text x="24" y="40" fill="#e6edf3" fontFamily="JetBrains Mono, monospace" fontSize="14">
        {"<3D />"}
      </text>
    </svg>
  );
}

// Full-screen detail view for one project; ← → move between projects, Esc closes.
function ProjectModal({ index, onClose, onMove }) {
  const project = projects[index];
  const closeRef = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onMove(1);
      else if (e.key === "ArrowLeft") onMove(-1);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, [onClose, onMove]);

  return (
    <motion.div
      className="fixed inset-0 z-[58] flex items-center justify-center bg-ink/90 p-3 sm:p-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.article
        key={project.name}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-title"
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10 }}
        transition={{ duration: 0.25 }}
        className="card grid max-h-full w-full max-w-4xl overflow-y-auto !bg-surface md:grid-cols-[1.1fr_1fr]"
      >
        <div className="relative min-h-[220px] border-b border-line bg-raised md:border-b-0 md:border-r">
          {project.image ? (
            <img src={project.image} alt={`${project.name} screenshot`} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center">
              <Visual kind={project.visual} />
            </div>
          )}
        </div>
        <div className="flex flex-col p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <p className="font-mono text-xs text-muted">
              {project.kind} · {index + 1}/{projects.length}
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="chip hover:border-mint/60 hover:text-mint"
            >
              esc ✕
            </button>
          </div>
          <h3 id="project-title" className="mt-3 text-3xl font-semibold text-text">
            {project.name}
          </h3>
          <p className="mt-4 leading-relaxed text-muted">{project.description}</p>
          <p className="mt-6 font-mono text-xs text-muted">stack · click to highlight across the site</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {project.tags.map((t) => (
              <SkillChip key={t} name={t} count={usageOf(t).length} />
            ))}
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-3 pt-8">
            {project.live && (
              <a href={project.live} target="_blank" rel="noopener noreferrer" className="btn-primary py-2 text-sm">
                Live site ↗
              </a>
            )}
            {project.source ? (
              <a
                href={project.source}
                target="_blank"
                rel="noopener noreferrer"
                className={project.live ? "btn-ghost py-2 text-sm" : "btn-primary py-2 text-sm"}
              >
                View source ↗
              </a>
            ) : (
              <span className="font-mono text-xs text-muted">code and a demo available on request</span>
            )}
            <span className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={() => onMove(-1)}
                aria-label="Previous project"
                className="btn-ghost px-3 py-2 text-sm"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => onMove(1)}
                aria-label="Next project"
                className="btn-ghost px-3 py-2 text-sm"
              >
                →
              </button>
            </span>
          </div>
        </div>
      </motion.article>
    </motion.div>
  );
}

function ProjectCard({ project, index, onOpen }) {
  const { focus } = useFocus();
  const match = uses(project.tags, focus);
  const dimmed = focus && !match;

  return (
    <motion.div
      layout
      variants={reveal}
      custom={index % 2}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.25 }}
    >
      <TiltCard
        className={`card spot group flex h-full flex-col overflow-hidden transition-opacity duration-300 ${dimmed ? "opacity-40" : ""} ${
          match ? "border-mint/70 shadow-[0_0_0_1px_#5eead4,0_20px_60px_-20px_rgba(94,234,212,0.35)]" : ""
        }`}
      >
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open ${project.name} details`}
          className="relative block aspect-[16/9] w-full overflow-hidden border-b border-line bg-raised"
        >
          <span className="absolute inset-0 z-10 flex items-center justify-center bg-ink/60 font-mono text-sm text-mint opacity-0 transition-opacity group-hover:opacity-100">
            open details ↗
          </span>
          {project.image ? (
            <img
              src={project.image}
              alt={`${project.name} screenshot`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <Visual kind={project.visual} />
          )}
          <span className="absolute left-3 top-3 rounded-full border border-line bg-ink/90 px-2.5 py-1 font-mono text-[11px] text-muted">
            {project.kind}
          </span>
        </button>
        <div className="flex flex-1 flex-col p-6">
          <h3 className="text-xl font-semibold text-text">
            <button type="button" onClick={onOpen} className="text-left hover:text-mint">
              {project.name}
            </button>
          </h3>
          <p className="mt-3 flex-1 leading-relaxed text-muted">{project.description}</p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technologies (click to highlight)">
            {project.tags.map((t) => (
              <li key={t}>
                <SkillChip name={t} />
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-4 font-mono text-sm">
            <button type="button" onClick={onOpen} className="text-mint hover:underline">
              Details →
            </button>
            {project.live && (
              <a href={project.live} target="_blank" rel="noopener noreferrer" className="text-mint hover:underline">
                Live ↗
              </a>
            )}
            {project.source && (
              <a href={project.source} target="_blank" rel="noopener noreferrer" className="text-mint hover:underline">
                View source ↗
              </a>
            )}
          </div>
        </div>
      </TiltCard>
    </motion.div>
  );
}

export default function Projects() {
  const [openIndex, setOpenIndex] = useState(null);
  const { focus, setFocus } = useFocus();

  const close = useCallback(() => setOpenIndex(null), []);
  const move = useCallback((step) => setOpenIndex((i) => (i + step + projects.length) % projects.length), []);

  // The terminal's `open <project>` command lands here.
  useEffect(() => {
    const onOpen = (e) => {
      const i = projects.findIndex((p) => p.name === e.detail);
      if (i >= 0) setOpenIndex(i);
    };
    window.addEventListener(EVENTS.openProject, onOpen);
    return () => window.removeEventListener(EVENTS.openProject, onOpen);
  }, []);

  return (
    <Section id="projects" index="04" eyebrow="projects" title="Selected work.">
      <div className="-mt-6 mb-10 flex flex-wrap items-center gap-3">
        <p className="max-w-2xl text-muted">
          Personal and academic work. Client projects from my job are confidential, so they aren&apos;t shown here. More
          code on{" "}
          <a href={links.github} target="_blank" rel="noopener noreferrer" className="text-mint hover:underline">
            GitHub
          </a>
          .
        </p>
        {focus && (
          <button type="button" onClick={() => setFocus(null)} className="chip !border-mint/60 !text-mint">
            highlighting {focus} ✕
          </button>
        )}
      </div>

      <motion.div layout className="grid gap-6 md:grid-cols-2" style={{ perspective: 1200 }}>
        {projects.map((p, i) => (
          <ProjectCard key={p.name} project={p} index={i} onOpen={() => setOpenIndex(i)} />
        ))}
      </motion.div>

      <AnimatePresence>
        {openIndex !== null && <ProjectModal index={openIndex} onClose={close} onMove={move} />}
      </AnimatePresence>
    </Section>
  );
}
