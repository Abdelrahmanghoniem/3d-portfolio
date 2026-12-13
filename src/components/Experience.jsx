import { useId, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { experiences, learning } from "../constants";
import { useFocus } from "../context";
import { uses } from "../utils/skills";
import Section from "./Section";
import { SkillChip } from "./ui";

function Job({ job, index }) {
  const [open, setOpen] = useState(index === 0);
  const { focus } = useFocus();
  const match = uses(job.stack, focus);
  const [first, ...rest] = job.points;

  return (
    <motion.li
      className="relative"
    >
      <span
        className={`absolute -left-[29px] top-7 h-3 w-3 rounded-full border-2 sm:-left-[45px] ${
          job.current ? "border-mint bg-mint ring-4 ring-mint/15" : "border-muted bg-ink"
        }`}
        aria-hidden="true"
      />
      <article
        className={`card spot p-5 sm:p-8 ${match ? "!border-mint/70" : ""}`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h3 className="text-xl font-semibold text-text">
            {job.role} <span className="text-muted">· {job.company}</span>
          </h3>
          <p className="text-sm tabular-nums text-muted">{job.date}</p>
        </div>

        <ul className="mt-4 space-y-2 text-muted sm:mt-5 sm:space-y-3">
          <li className="flex gap-3 leading-relaxed">
            <span className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-mint" aria-hidden="true" />
            {first}
          </li>
          <AnimatePresence initial={false}>
            {open &&
              rest.map((point) => (
                <motion.li
                  key={point}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex gap-3 overflow-hidden leading-relaxed"
                >
                  <span className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-mint" aria-hidden="true" />
                  {point}
                </motion.li>
              ))}
          </AnimatePresence>
        </ul>

        {rest.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="link mt-3 min-h-[32px] text-sm sm:mt-4"
          >
            {open ? "Show less" : `Show ${rest.length} more`}
            <ChevronDown size={15} aria-hidden="true" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          </button>
        )}

        <div className="mt-5 flex flex-wrap gap-2 sm:mt-6" aria-label="Technologies (click to highlight)">
          {job.stack.map((s) => (
            <SkillChip key={s} name={s} />
          ))}
        </div>
      </article>
    </motion.li>
  );
}

// Courses & certificates as a compact list: everything visible at a glance.
function Courses() {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface/[0.92]">
      {learning.map((c) => (
        <li key={c.title} className="px-5 py-3 sm:px-8 sm:py-4">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-medium text-text">{c.title}</p>
            <p className="shrink-0 text-sm tabular-nums text-muted">{c.date}</p>
          </div>
          <p className="mt-0.5 text-sm text-muted">
            {c.issuer} · {c.notes[0]}
          </p>
        </li>
      ))}
    </ul>
  );
}

const TABS = [
  { id: "timeline", label: "Experience" },
  { id: "courses", label: "Education & courses" },
];

export default function Experience() {
  const listRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 75%", "end 55%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });
  const [tab, setTab] = useState(TABS[0].id);
  const tabsId = useId();

  return (
    <Section id="experience" title="Where I've been building.">
      <div role="tablist" aria-label="Experience sections" className="mb-6 flex flex-wrap gap-2 sm:mb-8">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${tabsId}-${t.id}-tab`}
            aria-selected={tab === t.id}
            aria-controls={`${tabsId}-${t.id}-panel`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              const i = TABS.findIndex((x) => x.id === tab);
              const next = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
              setTab(next.id);
              document.getElementById(`${tabsId}-${next.id}-tab`)?.focus();
            }}
            className="tab"
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${tabsId}-timeline-panel`}
        aria-labelledby={`${tabsId}-timeline-tab`}
        hidden={tab !== "timeline"}
      >
        <div ref={listRef} className="relative">
          <span className="absolute left-0 top-0 h-full w-px bg-line" aria-hidden="true" />
          <motion.span
            style={{ scaleY: fill }}
            className="absolute left-0 top-0 h-full w-px origin-top bg-gradient-to-b from-mint to-indigo shadow-[0_0_8px_#5eead4]"
            aria-hidden="true"
          />
          <ol className="space-y-4 pl-6 sm:space-y-6 sm:pl-10">
            {experiences.map((job, i) => (
              <Job key={`${job.company}-${job.role}`} job={job} index={i} />
            ))}
          </ol>
        </div>
      </div>

      <div
        role="tabpanel"
        id={`${tabsId}-courses-panel`}
        aria-labelledby={`${tabsId}-courses-tab`}
        hidden={tab !== "courses"}
      >
        <Courses />
      </div>
    </Section>
  );
}
