import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, X } from "lucide-react";
import { skillGroups } from "../constants";
import { useFocus } from "../context";
import { scrollToSection } from "../utils/events";
import { usageOf } from "../utils/skills";
import Section from "./Section";
import { SkillChip } from "./ui";

const dotClass = {
  mint: "bg-mint",
  indigo: "bg-indigo",
  amber: "bg-amber",
  claude: "bg-claude",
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
            <p className="text-sm text-text">
              <span className="font-medium text-mint">{focus}</span>
              {usage.length ? " is used in:" : " is in my toolbox, from courses and side work."}
            </p>
            <ul className="flex flex-wrap gap-2">
              {usage.map((u) => (
                <li key={u.label}>
                  <button type="button" onClick={() => scrollToSection(u.section)} className="chip">
                    {u.label} <ArrowDown size={13} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setFocus(null)}
              className="ml-auto inline-flex min-h-[32px] items-center gap-1 text-sm text-muted hover:text-text"
            >
              Clear <X size={14} aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Skills() {
  return (
    <Section id="skills" title="The toolbox, end to end.">
      <p className="-mt-6 mb-8 text-muted">Click a skill to see where I&apos;ve used it.</p>
      <FocusPanel />

      <dl className="border-t border-line">
        {skillGroups.map((g) => (
          <div key={g.title} className="grid gap-3 border-b border-line py-5 sm:grid-cols-[220px_1fr] sm:gap-8">
            <dt className="flex items-center gap-2.5 pt-1 font-medium text-text sm:items-start">
              <span className={`h-2 w-2 shrink-0 rounded-full sm:mt-2 ${dotClass[g.tone]}`} aria-hidden="true" />
              {g.title}
            </dt>
            <dd>
              <ul className="flex flex-wrap gap-2">
                {g.skills.map((s) => (
                  <li key={s}>
                    <SkillChip name={s} count={usageOf(s).length} />
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
