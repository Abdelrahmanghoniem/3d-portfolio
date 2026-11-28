import { motion } from "framer-motion";
import { about, highlights } from "../constants";
import { reveal } from "../utils/motion";
import Section from "./Section";
import Terminal from "./Terminal";

export default function About() {
  return (
    <Section id="about" index="01" eyebrow="about" title="Production apps, end to end.">
      <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5 text-lg leading-relaxed text-muted">
          {about.map((p, i) => (
            <motion.p
              key={i}
              variants={reveal}
              custom={i}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true }}
            >
              {p}
            </motion.p>
          ))}
        </div>

        <ul className="grid grid-cols-2 gap-px self-start overflow-hidden rounded-2xl border border-line bg-line">
          {highlights.map((h, i) => (
            <motion.li
              key={h.label}
              variants={reveal}
              custom={i}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true }}
            >
              <a
                href={`#${h.target}`}
                className="spot group block h-full bg-surface p-5 transition-colors hover:bg-raised"
              >
                <span className="flex items-center justify-between font-mono text-xs uppercase tracking-wider text-muted">
                  {h.label}
                  <span className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    →
                  </span>
                </span>
                <span className="mt-2 block font-medium text-text">{h.value}</span>
              </a>
            </motion.li>
          ))}
        </ul>
      </div>

      <motion.div
        variants={reveal}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.3 }}
        className="mt-14"
      >
        <p className="mb-4 font-mono text-sm text-muted">{"// prefer typing? try `whoami`, `skills` or `hire`"}</p>
        <Terminal />
      </motion.div>
    </Section>
  );
}
