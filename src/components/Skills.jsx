import { useId, useState } from "react";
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
  const [active, setActive] = useState(0);
  const tabsId = useId();
  const group = skillGroups[active];

  return (
    <Section id="skills" title="The toolbox, end to end.">
      <p className="-mt-6 mb-8 text-muted">Click a skill to see where I&apos;ve used it.</p>
      <FocusPanel />

      <div role="tablist" aria-label="Skill groups" className="mb-6 flex flex-wrap gap-2">
        {skillGroups.map((g, i) => (
          <button
            key={g.title}
            type="button"
            role="tab"
            id={`${tabsId}-${i}-tab`}
            aria-selected={active === i}
            aria-controls={`${tabsId}-${i}-panel`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              const next = (active + (e.key === "ArrowRight" ? 1 : skillGroups.length - 1)) % skillGroups.length;
              setActive(next);
              document.getElementById(`${tabsId}-${next}-tab`)?.focus();
            }}
            className="tab"
          >
            <span className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${dotClass[g.tone]}`} aria-hidden="true" />
            {g.title}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${tabsId}-${active}-panel`} aria-labelledby={`${tabsId}-${active}-tab`}>
        <ul className="flex flex-wrap gap-2">
          {group.skills.map((s) => (
            <li key={s}>
              <SkillChip name={s} count={usageOf(s).length} />
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
