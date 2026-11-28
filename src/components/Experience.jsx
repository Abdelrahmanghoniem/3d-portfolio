import { useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { experiences, learning } from "../constants";
import { useFocus } from "../context";
import { reveal } from "../utils/motion";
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
      variants={reveal}
      custom={index}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.3 }}
      className="relative"
    >
      <span
        className={`absolute -left-[29px] top-7 h-3 w-3 rounded-full border-2 sm:-left-[45px] ${
          job.current ? "border-mint bg-mint shadow-[0_0_12px_#5eead4]" : "border-muted bg-ink"
        }`}
        aria-hidden="true"
      />
      <article
        className={`card spot p-6 transition-shadow sm:p-8 ${match ? "border-mint/60 shadow-[0_0_0_1px_#5eead4]" : ""}`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h3 className="text-xl font-semibold text-text">
            {job.role} <span className="text-muted">· {job.company}</span>
          </h3>
          <p className="font-mono text-sm text-muted">{job.date}</p>
        </div>

        <ul className="mt-5 space-y-3 text-muted">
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
            className="mt-4 font-mono text-xs text-mint hover:underline"
          >
            {open ? "− show less" : `+ ${rest.length} more`}
          </button>
        )}

        <div className="mt-6 flex flex-wrap gap-2" aria-label="Technologies (click to highlight)">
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
    <div className="mt-16">
      <h3 className="font-mono text-sm text-muted">{"// courses & certificates"}</h3>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {learning.map((c, i) => (
          <motion.li
            key={c.title}
            variants={reveal}
            custom={i}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="card spot p-5"
          >
            <div className="flex items-start justify-between gap-4">
              <p className="font-medium text-text">{c.title}</p>
              <p className="shrink-0 font-mono text-xs text-muted">{c.date}</p>
            </div>
            <p className="mt-1 text-sm text-muted">
              {c.issuer} · {c.notes[0]}
            </p>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

export default function Experience() {
  const listRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 75%", "end 55%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });

  return (
    <Section id="experience" index="02" eyebrow="experience" title="Where I've been building.">
      <div ref={listRef} className="relative">
        <span className="absolute left-0 top-0 h-full w-px bg-line" aria-hidden="true" />
        <motion.span
          style={{ scaleY: fill }}
          className="absolute left-0 top-0 h-full w-px origin-top bg-gradient-to-b from-mint to-indigo shadow-[0_0_8px_#5eead4]"
          aria-hidden="true"
        />
        <ol className="space-y-6 pl-6 sm:pl-10">
          {experiences.map((job, i) => (
            <Job key={`${job.company}-${job.role}`} job={job} index={i} />
          ))}
        </ol>
      </div>

      <Courses />
    </Section>
  );
}
