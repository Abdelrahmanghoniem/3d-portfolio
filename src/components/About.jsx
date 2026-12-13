import { ArrowDown } from "lucide-react";
import { about, highlights } from "../constants";
import Section from "./Section";
import Terminal from "./Terminal";

const Cmd = ({ children }) => <code className="font-mono text-[0.9em] text-text">{children}</code>;

export default function About() {
  return (
    <Section id="about" title="Production apps, end to end.">
      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12">
        <div className="max-w-[65ch] space-y-5 text-pretty text-lg leading-relaxed text-muted">
          {about.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <ul className="grid grid-cols-2 gap-px self-start overflow-hidden rounded-2xl border border-line bg-line">
          {highlights.map((h) => (
            <li key={h.label}>
              <a
                href={`#${h.target}`}
                className="spot group block h-full bg-surface p-5 transition-colors hover:bg-raised"
              >
                <span className="flex items-center justify-between text-sm text-muted">
                  {h.label}
                  <ArrowDown
                    size={15}
                    aria-hidden="true"
                    className="opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-y-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
                  />
                </span>
                <span className="mt-1.5 block font-medium text-text">{h.value}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8">
        <p className="mb-4 text-muted">
          Prefer typing? Try <Cmd>whoami</Cmd>, <Cmd>skills</Cmd> or <Cmd>hire</Cmd> below.
        </p>
        <Terminal />
      </div>
    </Section>
  );
}
