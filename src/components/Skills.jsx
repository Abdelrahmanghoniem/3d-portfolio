import { AnimatePresence, motion } from "framer-motion";
import { skillGroups } from "../constants";
import { useFocus } from "../context";
import { scrollToSection } from "../utils/events";
import { reveal } from "../utils/motion";
import { usageOf } from "../utils/skills";
import Section from "./Section";
import { SkillChip } from "./ui";

const toneClass = {
  mint: "text-mint",
  indigo: "text-indigo",
  amber: "text-amber",
  claude: "text-claude",
};

// Shows where the clicked skill was used, with links to jump there.
function FocusPanel() {
  const { focus, setFocus } = useFocus();
  const usage = focus ? usageOf(focus) : [];

  return (
    <AnimatePresence>
      {focus && (
        <motion.div
          initial={{ opacity: 0, y: -8, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -8, height: 0 }}
          className="overflow-hidden"
        >
          <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-mint/40 bg-mint/5 px-5 py-4">
            <p className="font-mono text-sm text-text">
              <span className="text-mint">{focus}</span>
              {usage.length ? " is used in:" : " is in my toolbox, from courses and side work."}
            </p>
            <ul className="flex flex-wrap gap-2">
              {usage.map((u) => (
                <li key={u.label}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(u.section)}
                    className="rounded-md border border-line bg-raised px-2.5 py-1 text-sm text-text hover:border-mint/60 hover:text-mint"
                  >
                    {u.label} ↓
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setFocus(null)}
              className="ml-auto font-mono text-xs text-muted hover:text-text"
            >
              clear ✕
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Skills() {
  return (
    <Section id="skills" index="03" eyebrow="skills" title="The toolbox, end to end.">
      <p className="-mt-6 mb-6 font-mono text-xs text-muted">Click a skill to see where I&apos;ve used it.</p>
      <FocusPanel />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {skillGroups.map((g, i) => (
          <motion.article
            key={g.title}
            variants={reveal}
            custom={i}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.3 }}
            className="card spot p-6"
          >
            <h3 className={`font-mono text-sm ${toneClass[g.tone]}`}>
              {String(i + 1).padStart(2, "0")} · {g.title}
            </h3>
            <ul className="mt-5 flex flex-wrap gap-2">
              {g.skills.map((s) => (
                <li key={s}>
                  <SkillChip name={s} count={usageOf(s).length} />
                </li>
              ))}
            </ul>
          </motion.article>
        ))}
      </div>
    </Section>
  );
}
