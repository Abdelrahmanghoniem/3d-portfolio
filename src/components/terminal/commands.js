import {
  claude,
  experiences,
  learning,
  links,
  particleThemes,
  profile,
  projects,
  sceneSections,
  skillGroups,
} from "../../constants";
import {
  copyText,
  emit,
  EVENTS,
  morphTo,
  scrollToSection,
  setTheme,
  shockwave,
  supernova,
  playGame,
  toggleSwarm,
} from "../../utils/events";
import { usageOf } from "../../utils/skills";

// Output line helpers. A line can be plain text, a clickable command, a link, or a preformatted block.
export const out = (text, tone) => ({ text, tone });
export const cmd = (text, run, hint) => ({ text, run, hint });
export const link = (text, href) => ({ text, href });
export const pre = (text, tone) => ({ text, tone, pre: true });

export const SECTIONS = sceneSections.map((s) => s.id).filter((id) => id !== "top");
export const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
const SHAPES = sceneSections.map((s) => slug(s.shape.split(" · ")[0]));
const ALL_SKILLS = skillGroups.flatMap((g) => g.skills);

const JOKES = [
  "There are 10 kinds of people: those who understand binary and those who don't.",
  "A SQL query walks into a bar, sees two tables and asks: may I JOIN you?",
  "It works on my machine. So we shipped my machine.",
  "I'd tell you a UDP joke, but you might not get it.",
  "Debugging: being the detective in a crime movie where you're also the murderer.",
  "!false. It's funny because it's true.",
];

export const HELP = [
  ["help", "list commands"],
  ["whoami", "who's behind this site"],
  ["neofetch", "system info, portfolio edition"],
  ["skills [group]", "the toolbox"],
  ["skill <name>", "where I've used a skill"],
  ["experience", "where I've worked"],
  ["courses", "what I've studied"],
  ["projects", "selected work"],
  ["open <project>", "open a project's details"],
  ["cd <section>", "jump to a section"],
  ["hire", "start a message to me, step by step"],
  ["email | resume | github", "contact shortcuts"],
  ["morph <shape>", "reshape the 3D particles"],
  ["theme <name>", "recolour the particles"],
  ["shock | supernova", "play with the particles"],
  ["play", "the Ship It game"],
  ["claude", "how I build with Claude"],
  ["swarm", "replay the Claude crew building the page"],
  ["guess", "a number-guessing game"],
  ["matrix", "you know what this does"],
  ["joke", "a developer joke"],
  ["history | clear | exit", "housekeeping"],
];

// What Tab can complete after each command.
export const ARGUMENTS = {
  cd: SECTIONS,
  open: projects.map((p) => slug(p.name)),
  skill: ALL_SKILLS.map((s) => s.toLowerCase()),
  skills: skillGroups.map((g) => slug(g.title)),
  morph: SHAPES,
  theme: particleThemes.map((t) => t.name),
};

export const COMMANDS = [
  ...new Set(HELP.flatMap(([c]) => c.split(" | ").map((x) => x.split(" ")[0]))),
  "ls",
  "sudo",
  "date",
  "echo",
  "contact",
  "about",
];

// Forgiving lookup: exact, then prefix, then any word's prefix ("helix" finds "timeline-helix"), then substring.
export function findOption(options, value) {
  const v = slug(value);
  if (!v) return undefined;
  return (
    options.find((o) => slug(o) === v) ??
    options.find((o) => slug(o).startsWith(v)) ??
    options.find((o) =>
      slug(o)
        .split("-")
        .some((part) => part.startsWith(v)),
    ) ??
    options.find((o) => slug(o).includes(v))
  );
}

// Edit distance, for "did you mean …?" on typos like `skils`.
function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

function closestCommand(word) {
  const w = word.toLowerCase();
  const [best] = COMMANDS.map((c) => [c, distance(w, c)]).sort((x, y) => x[1] - y[1]);
  return best && best[1] <= 2 ? best[0] : "";
}

// Returns the full suggested command line for the current input, or "".
export function complete(input) {
  const raw = input.replace(/^\s+/, "");
  if (!raw) return "";
  const [name, ...rest] = raw.split(" ");
  if (!rest.length) return COMMANDS.find((c) => c.startsWith(name.toLowerCase()) && c !== name) ?? "";
  const options = ARGUMENTS[name.toLowerCase()];
  const arg = rest.join(" ");
  const match = options && arg.trim() ? findOption(options, arg) : undefined;
  return match && match !== arg.toLowerCase() ? `${name} ${match}` : "";
}

const CLAUDE_ART = String.raw`  \ | /
 —  ✳  —`;

const neofetchLogo = String.raw`
     ▄▀▀▀▀▀▀▀▀▄
   ▄▀  ▄▀▀▄   ▀▄
  █   █▄▄▄█ ▄▀▀ █
  █   █   █ █ ▀█ █
   ▀▄ ▀   ▀ ▀▀▀▄▀
     ▀▄▄▄▄▄▄▄▀ `;

// Runs one command. `ctx` gives access to React-side actions (focus a skill, start a program, …).
export function run(raw, ctx) {
  const trimmed = raw.trim();
  const [name = "", ...args] = trimmed.split(/\s+/);
  const arg = args.join(" ");

  switch (name.toLowerCase()) {
    case "":
      return [];
    case "help":
      return [
        out("Click any command, or type it. Tab completes, ↑↓ browse history.", "muted"),
        ...HELP.map(([c, d]) => cmd(c.padEnd(24) + d, c.split(" ")[0])),
      ];
    case "whoami":
    case "about":
      return [out(profile.name, "accent"), out(`${profile.role} · ${profile.location}`), out(profile.pitch, "muted")];
    case "neofetch": {
      const info = [
        `guest@ghoniem.dev`,
        `-----------------`,
        `Name      ${profile.name}`,
        `Role      ${profile.role}`,
        `Location  ${profile.location}`,
        `Shell     portfolio-zsh 2.0`,
        `Stack     React · Node.js · SQL Server · MongoDB`,
        `AI        Claude · Cursor · MCP servers`,
        `Tests     Playwright · unit tests · Postman`,
        `Skills    ${ALL_SKILLS.length}`,
        `Projects  ${projects.length}`,
        `Uptime    since ${experiences.at(-1).date.split(" — ")[0]}`,
      ];
      const logo = neofetchLogo.split("\n").slice(1);
      const width = Math.max(...logo.map((l) => l.length)) + 3;
      const rows = Math.max(logo.length, info.length);
      return [
        pre(
          Array.from({ length: rows }, (_, i) => (logo[i] ?? "").padEnd(width) + (info[i] ?? "")).join("\n"),
          "accent",
        ),
      ];
    }
    case "skills": {
      const title = findOption(
        skillGroups.map((g) => g.title),
        arg,
      );
      const group = skillGroups.find((g) => g.title === title);
      if (arg && !group) return [out(`no group '${arg}'. try: ${ARGUMENTS.skills.join(", ")}`, "error")];
      const groups = group ? [group] : skillGroups;
      return [
        ...groups.map((g) => out(`${g.title.padEnd(18)}${g.skills.join(", ")}`)),
        cmd("→ see them on the page", "cd skills"),
      ];
    }
    case "skill": {
      const found = findOption(ALL_SKILLS, arg);
      if (!found)
        return [
          out(
            arg ? `no skill called '${arg}'. a few to try:` : "usage: skill <name>. a few to try:",
            arg ? "error" : "muted",
          ),
          ...["react", "sql server", "playwright", "claude"].map((s) => cmd(`  skill ${s}`, `skill ${s}`)),
        ];
      ctx.setFocus(found);
      const usage = usageOf(found);
      return [
        out(`${found} — highlighted across the page`, "accent"),
        ...(usage.length
          ? usage.map((u) => cmd(`  ↳ ${u.label}`, `cd ${u.section}`))
          : [out("  from courses and side work", "muted")]),
      ];
    }
    case "experience":
      return [
        ...experiences.map((e) => out(`${e.date.padEnd(22)}${e.role} @ ${e.company}`)),
        cmd("→ cd experience", "cd experience"),
      ];
    case "courses":
      return learning.map((c) => out(`${c.date.padEnd(10)}${c.title} · ${c.issuer}`));
    case "projects":
    case "ls":
      if (name === "ls" && arg !== "projects") return [out(SECTIONS.join("  ")), cmd("ls projects", "ls projects")];
      return projects.map((p) => cmd(`${p.name.padEnd(28)}${p.kind}`, `open ${slug(p.name)}`));
    case "open": {
      const projectName = findOption(
        projects.map((p) => p.name),
        arg,
      );
      const project = projects.find((p) => p.name === projectName);
      if (!project)
        return [
          out("which one?", "muted"),
          ...projects.map((p) => cmd(`  open ${slug(p.name)}`, `open ${slug(p.name)}`)),
        ];
      scrollToSection("projects");
      setTimeout(() => emit(EVENTS.openProject, project.name), 500);
      return [out(`opening ${project.name}…`, "accent")];
    }
    case "cd":
      if (!SECTIONS.includes(arg))
        return [
          out(`cd: no such section: ${arg || "(none)"}`, "error"),
          ...SECTIONS.map((s) => cmd(`  cd ${s}`, `cd ${s}`)),
        ];
      setTimeout(() => scrollToSection(arg), 150);
      return [out(`→ ${arg}`, "accent")];
    case "contact":
      return [
        out(`email   ${links.email}`),
        link(`github  ${links.github}`, links.github),
        cmd("→ write me a message step by step: hire", "hire"),
      ];
    case "email":
      copyText(links.email, "Email copied ✔");
      return [out(`copied ${links.email} to your clipboard`, "accent")];
    case "resume":
      window.open(links.cv, "_blank", "noopener");
      return [out("opening résumé in a new tab…")];
    case "github":
      window.open(links.github, "_blank", "noopener");
      return [out("opening GitHub in a new tab…")];
    case "morph": {
      const index = SHAPES.indexOf(findOption(SHAPES, arg));
      if (index < 0) return [out("morph into what?", "muted"), ...SHAPES.map((s) => cmd(`  morph ${s}`, `morph ${s}`))];
      morphTo(index);
      return [out(`particles → ${sceneSections[index].shape}`, "accent")];
    }
    case "theme": {
      const index = particleThemes.findIndex(
        (t) =>
          t.name ===
          findOption(
            particleThemes.map((x) => x.name),
            arg,
          ),
      );
      if (index < 0)
        return [
          out("pick a theme:", "muted"),
          ...particleThemes.map((t) => cmd(`  theme ${t.name}`, `theme ${t.name}`)),
        ];
      setTheme(index);
      return [out(`particles recoloured: ${particleThemes[index].name}`, "accent")];
    }
    case "shock":
      shockwave();
      return [out("💥 boom. look at the particles.", "accent")];
    case "supernova":
      supernova();
      return [out("✷ supernova. give it a second to pull itself back together.", "accent")];
    case "swarm":
      toggleSwarm();
      return [out("✳ replaying the Claude crew building the page.", "claude")];
    case "play":
      playGame();
      return [out("🚀 scrolling to Ship It: build 5 features layer by layer, then ship them.", "accent")];
    case "claude":
      playGame();
      return [
        pre(CLAUDE_ART + "   " + claude.headline, "claude"),
        ...claude.points.map((p) => out(`  ▹ ${p}`)),
        out("→ scrolling to the Built with Claude card, next to the Ship It game", "claude"),
        cmd("→ or make the 3D Claude-coloured: theme claude", "theme claude"),
      ];
    case "guess":
      return ctx.start("guess");
    case "hire":
    case "sudo":
      if (name === "sudo" && /rm\s+-rf/.test(arg)) {
        ctx.shake();
        return [out("nice try. this portfolio is read-only. 😄", "error")];
      }
      return ctx.start("hire");
    case "matrix":
      ctx.matrix();
      return [out("wake up, neo… (press any key to exit)", "accent")];
    case "joke":
      return [out(JOKES[Math.floor(Math.random() * JOKES.length)])];
    case "history":
      return ctx.history.length
        ? ctx.history.map((h, i) => cmd(`${String(i + 1).padStart(3)}  ${h}`, h))
        : [out("no history yet", "muted")];
    case "date":
      return [out(new Date().toString())];
    case "echo":
      return [out(arg)];
    case "exit":
      ctx.close();
      return [];
    default: {
      const guess = complete(name) || closestCommand(name);
      return [
        out(`command not found: ${name}`, "error"),
        guess ? cmd(`did you mean '${guess}'?`, guess) : cmd("type 'help' for the list", "help"),
      ];
    }
  }
}

// Interactive programs that take over the prompt until they finish.
export const PROGRAMS = {
  guess: {
    prompt: "guess›",
    start: () => ({ target: 1 + Math.floor(Math.random() * 100), tries: 0 }),
    intro: [out("I'm thinking of a number between 1 and 100. (type 'quit' to stop)", "accent")],
    step(state, value) {
      const n = Number(value);
      if (!Number.isInteger(n) || n < 1 || n > 100)
        return { state, lines: [out("a whole number from 1 to 100, please", "error")] };
      const tries = state.tries + 1;
      if (n === state.target) {
        supernova();
        return {
          done: true,
          lines: [
            out(
              `🎉 ${n} it is! ${tries} ${tries === 1 ? "try" : "tries"}. (fun fact: my first internship task was this exact game)`,
              "accent",
            ),
          ],
        };
      }
      const hint = n < state.target ? "higher ↑" : "lower ↓";
      const warm = Math.abs(n - state.target) <= 5 ? " · very warm 🔥" : "";
      return { state: { ...state, tries }, lines: [out(`${hint}${warm}`)] };
    },
  },
  hire: {
    prompt: "name›",
    start: () => ({ step: "name" }),
    intro: [
      out("Let's write me a message. I'll ask 3 quick questions. (type 'quit' to stop)", "accent"),
      out("What's your name?"),
    ],
    step(state, value) {
      const v = value.trim();
      if (state.step === "name") {
        if (!v) return { state, lines: [out("I didn't catch that. Your name?", "error")] };
        return {
          state: { ...state, step: "email", name: v },
          prompt: "email›",
          lines: [out(`Nice to meet you, ${v}. Your email?`)],
        };
      }
      if (state.step === "email") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
          return { state, lines: [out("that doesn't look like an email. try again?", "error")] };
        return {
          state: { ...state, step: "message", email: v },
          prompt: "message›",
          lines: [out("And what would you like to talk about?")],
        };
      }
      if (state.step === "message") {
        if (v.length < 10) return { state, lines: [out("a little more detail, please (10+ characters)", "error")] };
        return {
          state: { ...state, step: "confirm", message: v },
          prompt: "send? (y/n)›",
          lines: [
            out(`To: Abdelrahman · From: ${state.name} <${state.email}>`, "muted"),
            out(`"${v}"`),
            out("Put this in the contact form? (y/n)"),
          ],
        };
      }
      if (/^y(es)?$/i.test(v)) {
        emit(EVENTS.prefill, { name: state.name, email: state.email, message: state.message });
        setTimeout(() => scrollToSection("contact"), 300);
        return {
          done: true,
          lines: [out("✔ Filled in the contact form below. Hit send when you're ready.", "accent")],
        };
      }
      return { done: true, lines: [out("No problem, nothing was sent.", "muted")] };
    },
  },
};
