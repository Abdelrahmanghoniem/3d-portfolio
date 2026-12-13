import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { links, projects } from "../constants";
import { useFocus } from "../context";
import { EVENTS } from "../utils/events";
import { usageOf, uses } from "../utils/skills";
import Section from "./Section";
import { SkillChip } from "./ui";

// A screenshot shown as a browser window on the dark card, instead of a full-bleed white block.
function Shot({ src, alt }) {
  return (
    <div className="flex h-full items-end justify-center px-6 pt-6 sm:px-8 sm:pt-8">
      <div className="w-full overflow-hidden rounded-t-lg border border-b-0 border-line bg-surface shadow-[0_12px_40px_-12px_rgba(0,0,0,0.6)]">
        <div className="flex gap-1.5 border-b border-line px-3 py-2" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-line" />
          <span className="h-2 w-2 rounded-full bg-line" />
          <span className="h-2 w-2 rounded-full bg-line" />
        </div>
        <img src={src} alt={alt} loading="lazy" className="aspect-[16/9] w-full object-cover object-top" />
      </div>
    </div>
  );
}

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
        <div className="relative min-h-[220px] border-b border-line bg-raised md:aspect-[4/3] md:self-start md:border-b-0 md:border-r">
          {project.image ? (
            <Shot src={project.image} alt={`${project.name} screenshot`} />
          ) : (
            <div className="flex h-full items-center">
              <Visual kind={project.visual} />
            </div>
          )}
        </div>
        <div className="flex flex-col p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <p className="text-sm text-muted">
              {project.kind} · <span className="tabular-nums">{index + 1}/{projects.length}</span>
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close (Esc)"
              className="-mr-2 -mt-2 flex h-10 w-10 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-text"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <h3 id="project-title" className="mt-3 text-3xl font-semibold text-text">
            {project.name}
          </h3>
          <p className="mt-4 leading-relaxed text-muted">{project.description}</p>
          <p className="mt-6 text-sm text-muted">Stack (click to highlight it across the site)</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {project.tags.map((t) => (
              <SkillChip key={t} name={t} count={usageOf(t).length} />
            ))}
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-3 pt-8">
            {project.live && (
              <a href={project.live} target="_blank" rel="noopener noreferrer" className="btn-primary text-sm">
                Live site <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            )}
            {project.source ? (
              <a
                href={project.source}
                target="_blank"
                rel="noopener noreferrer"
                className={project.live ? "btn-ghost text-sm" : "btn-primary text-sm"}
              >
                View source <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            ) : (
              <span className="text-sm text-muted">Code and a demo available on request</span>
            )}
            <span className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={() => onMove(-1)}
                aria-label="Previous project"
                className="btn-ghost w-11 px-0"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onMove(1)}
                aria-label="Next project"
                className="btn-ghost w-11 px-0"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </span>
          </div>
        </div>
      </motion.article>
    </motion.div>
  );
}

function ProjectCard({ project, onOpen }) {
  const { focus } = useFocus();
  const match = uses(project.tags, focus);
  const dimmed = focus && !match;

  return (
    <motion.div layout className="w-[82%] max-w-[320px] shrink-0 snap-center sm:w-auto sm:max-w-none sm:shrink">
      <article
        className={`card spot group flex h-full flex-col overflow-hidden transition-[opacity,transform,border-color] duration-300 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 ${dimmed ? "opacity-40" : ""} ${match ? "!border-mint/70" : ""}`}
      >
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open ${project.name} details`}
          className="relative block aspect-[2/1] w-full overflow-hidden border-b border-line bg-raised sm:aspect-[16/9]"
        >
          <span className="block h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.02] motion-reduce:transform-none">
            {project.image ? <Shot src={project.image} alt={`${project.name} screenshot`} /> : <Visual kind={project.visual} />}
          </span>
        </button>
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <h3 className="text-xl font-semibold text-text">
            <button type="button" onClick={onOpen} className="text-left transition-colors hover:text-mint">
              {project.name}
            </button>
          </h3>
          <p className="mt-1 text-sm text-muted">{project.kind}</p>
          <p className="mt-3 line-clamp-2 flex-1 leading-relaxed text-muted sm:line-clamp-3">{project.description}</p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technologies (click to highlight)">
            {project.tags.map((t) => (
              <li key={t}>
                <SkillChip name={t} />
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <button type="button" onClick={onOpen} className="link min-h-[32px]">
              Details <ArrowRight size={15} aria-hidden="true" />
            </button>
            {project.live && (
              <a href={project.live} target="_blank" rel="noopener noreferrer" className="link min-h-[32px]">
                Live site <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            )}
            {project.source && (
              <a href={project.source} target="_blank" rel="noopener noreferrer" className="link min-h-[32px]">
                Source <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </article>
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
    <Section id="projects" title="Selected work.">
      <div className="-mt-6 mb-10 flex flex-wrap items-center gap-3">
        <p className="max-w-2xl text-muted">
          Personal and academic work. Client projects from my job are confidential, so they aren&apos;t shown here. More
          code on{" "}
          <a href={links.github} target="_blank" rel="noopener noreferrer" className="link">
            GitHub
          </a>
          .
        </p>
        {focus && (
          <button type="button" onClick={() => setFocus(null)} className="chip !border-mint/60 !text-mint">
            Highlighting {focus} <X size={13} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Phones: a swipeable row, one card tall, instead of every project stacked full-height. */}
      <motion.div
        layout
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3"
      >
        {projects.map((p, i) => (
          <ProjectCard key={p.name} project={p} onOpen={() => setOpenIndex(i)} />
        ))}
      </motion.div>
      <p className="mt-2 text-xs text-muted sm:hidden">Swipe for more →</p>

      <AnimatePresence>
        {openIndex !== null && <ProjectModal index={openIndex} onClose={close} onMove={move} />}
      </AnimatePresence>
    </Section>
  );
}
