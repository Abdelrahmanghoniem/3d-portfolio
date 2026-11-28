import { experiences, projects } from "../constants";

// Different spellings of the same technology across the content map to one key.
const ALIASES = {
  mui: "materialui",
  redux: "reduxtoolkit",
  react19: "react",
  tailwind4: "tailwindcss",
  threejsr3f: "threejs",
};

export function skillKey(name) {
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return ALIASES[key] ?? key;
}

// Where a skill shows up: jobs and projects that list it.
export function usageOf(skill) {
  const key = skillKey(skill);
  const jobs = experiences
    .filter((job) => job.stack.some((s) => skillKey(s) === key))
    .map((job) => ({ label: `${job.role} · ${job.company}`, section: "experience" }));
  const work = projects
    .filter((p) => p.tags.some((t) => skillKey(t) === key))
    .map((p) => ({ label: p.name, section: "projects" }));
  return [...jobs, ...work];
}

export const uses = (tags, focus) => Boolean(focus) && tags.some((t) => skillKey(t) === skillKey(focus));
